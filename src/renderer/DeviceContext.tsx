/* eslint-disable no-await-in-loop */
import React, { useReducer, createContext, useContext, useMemo } from "react";
import log from "electron-log/renderer";
import Device, { State } from "../api/comms/Device";
import ViaKeyboard, { ViaDeviceType } from "../api/via/ViaKeyboard";
import Hardware from "../api/hardware";

type CountProviderProps = { children: React.ReactNode };

type ContextType =
  | {
      state: State;
      dispatch: React.Dispatch<Action>;
    }
  | undefined;

export type Action =
  | { type: "changeCurrent"; payload: { selected: number; device: Device } }
  | { type: "addDevice"; payload: Device }
  | { type: "addDevices"; payload: Device[] }
  | { type: "addDevicesList"; payload: Device[] }
  | { type: "disconnect"; payload: string[] };

export type ActionType = "changeCurrent" | "addDevice" | "addDevicesList" | "disconnect";

export type Dispatch = (action: Action) => void;

const DeviceContext = createContext<ContextType>(undefined);

/**
 * The same keyboard can be found more than once, e.g. over serial and over HID: keep one instance per
 * chip ID, preferring the open (connected) one. Chip IDs are compared normalized, since serial and HID
 * report them with different whitespace.
 */
export function dedupeDevicesByChipId(devices: Device[]): Device[] {
  const deviceMap = new Map<string, Device>();

  devices.forEach(device => {
    const chipId = device.device?.chipId?.trim().toLowerCase();
    if (!chipId) {
      // If no chipId, add device as-is (shouldn't happen but handle gracefully)
      deviceMap.set(device.serialNumber, device);
      return;
    }

    const existing = deviceMap.get(chipId);
    if (!existing) {
      // First time seeing this chipId
      deviceMap.set(chipId, device);
    } else if (device.isClosed === false && existing.isClosed === true) {
      // Duplicate found - keep the one that is NOT closed
      deviceMap.set(chipId, device);
      log.info(`Replacing closed device with open device for chipId: ${chipId}`);
    } else {
      log.info(`Duplicate device found for chipId: ${chipId}, keeping the existing instance`);
    }
  });

  const newDevices = Array.from(deviceMap.values());
  if (devices.length !== newDevices.length) {
    log.info(`Removed ${devices.length - newDevices.length} duplicate device(s)`);
  }
  return newDevices;
}

function deviceReducer(state: State, action: Action) {
  // log.verbose("Entering DeviceREDUCER!!!", state, action);
  switch (action.type) {
    case "changeCurrent": {
      if (action.payload.selected === -1) {
        // We are working with Virtual keyboards here
        const newList = [...state.deviceList];
        newList.push(action.payload.device);
        log.warn("EXECUTED changeCurrent with selected === -1: ", action.payload, newList);
        return { selected: newList.length - 1, currentDevice: newList[newList.length - 1], deviceList: newList };
      }
      const newCurrent = state.deviceList[action.payload.selected];
      log.warn("EXECUTED changeCurrent: ", action.payload, newCurrent);
      return { ...state, selected: action.payload.selected, currentDevice: newCurrent };
    }
    case "addDevice": {
      const newDevices = [...state.deviceList];
      newDevices.push(action.payload);
      log.warn("EXECUTED addDevice: ", action.payload, newDevices);
      return { ...state, deviceList: newDevices, currentDevice: state.currentDevice, selected: state.selected };
    }
    case "addDevices": {
      let newDevices = [...state.deviceList];
      newDevices = newDevices.concat(action.payload);
      log.warn("EXECUTED addDevices: ", action.payload, newDevices);
      return { ...state, deviceList: newDevices, currentDevice: state.currentDevice, selected: state.selected };
    }
    case "addDevicesList": {
      const newDevices = dedupeDevicesByChipId(action.payload);

      // Bail out with the same state reference when the resulting list is
      // unchanged (e.g. repeated scans while no keyboard is connected), so
      // consumers whose effects/useCallback depend on state.deviceList don't
      // re-run and re-dispatch in a tight loop.
      const isSameDeviceList =
        newDevices.length === state.deviceList.length &&
        newDevices.every(device =>
          state.deviceList.some(
            existing => existing.serialNumber === device.serialNumber && existing.isClosed === device.isClosed,
          ),
        );
      if (isSameDeviceList) {
        return state;
      }

      log.warn("EXECUTED addDevicesList: ", action.payload, newDevices);
      return { ...state, deviceList: newDevices };
    }
    case "disconnect": {
      let newDevices = [...state.deviceList];
      let newSelected: number = state.selected;
      newDevices = newDevices.filter((device, index) => {
        const toRemove = action.payload.includes(device.serialNumber.toLowerCase());

        if (index < state.selected && newSelected > -1) newSelected -= 1;
        if (toRemove && state.selected === index) {
          log.info("entered with", state.selected, index, toRemove, device.serialNumber.toLowerCase());
          newSelected = -1;
        }

        return !toRemove;
      });
      // newSelected = state.selected >= newDevices.length ? -1 : state.selected;
      log.warn("EXECUTED disconnect: ", state.deviceList, state.selected, action.payload, newDevices);
      log.warn("new disconnected device: ", newSelected);
      return {
        ...state,
        deviceList: newDevices,
        currentDevice: newSelected === -1 ? undefined : newDevices[newSelected],
        selected: newSelected,
      };
    }
    default: {
      throw new Error(`Unhandled action type: ${action}`);
    }
  }
}

function DeviceProvider({ children }: CountProviderProps) {
  const [state, dispatch] = useReducer(deviceReducer, { currentDevice: undefined, selected: -1, deviceList: [] });
  // NOTE: you *might* need to memoize this value
  // Learn more in http://kcd.im/optimize-context
  // const value = { state, dispatch };
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

function useDevice() {
  const context = useContext(DeviceContext);
  if (context === undefined) {
    throw new Error("useDevice must be used within a DeviceProvider");
  }
  return context;
}

/**
 * QMK keyboards on VIA's raw HID interface that answer like one, skipping those already listed.
 * The raw interface is opened to read the keyboard's id, and stays open.
 */
const listVia = async (existingIDs: string[] = []) => {
  const found: Device[] = [];
  const viaDevs = await ViaKeyboard.getDevices(Hardware.via as ViaDeviceType[]);
  for (const hidDev of viaDevs) {
    const via = ViaKeyboard.of(hidDev);
    const supported = await via.probe();
    log.info("Checking supported for VIA: ", hidDev.productName, supported);
    if (supported && !existingIDs.includes(via.serialNumber.toLowerCase())) found.push(new Device(via));
  }
  return found;
};

const list = async () => listVia();

/**
 * Lists the keyboards not listed yet, and which listed ones are gone.
 * @param _bootloader Kept for the call sites; QMK bootloaders are UF2 drives, never listed.
 * @param existingIDs The IDs already in the device manager list.
 */
const listNonConnected = async (_bootloader: boolean, existingIDs: string[]) => {
  const lowerIDs = existingIDs.map(id => id?.toLowerCase());
  const finalDevices = await listVia(lowerIDs);
  const present = (await ViaKeyboard.getDevices(Hardware.via as ViaDeviceType[])).map(d => ViaKeyboard.of(d).serialNumber);
  const devicesToRemove = existingIDs.filter(id => !present.some(p => p && p.toLowerCase() === id?.toLowerCase()));
  return { finalDevices, devicesToRemove };
};

const connect = async (device: Device) => {
  try {
    if (device.type === "via") {
      await device.addVia();
      log.verbose("VIA keyboard connected");
      return device;
    }
  } catch (error) {
    log.error(error);
    throw error;
  }
  return undefined;
};

const disconnect = async (device: Device) => {
  if (!device) return false;
  try {
    if (!device?.isClosed) await device.close();
    log.verbose("device disconnected successfully");
    return true;
  } catch (error) {
    log.error(error);
    return false;
  }
};

const DeviceTools = {
  list,
  listNonConnected,
  connect,
  disconnect,
};

export { DeviceProvider, useDevice, DeviceTools };
