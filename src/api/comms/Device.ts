import log from "electron-log/renderer";
import { DygmaDeviceType } from "@Renderer/types/dygmaDefs";
import ViaKeyboard from "../via/ViaKeyboard";
import DeviceMap from "./deviceMap";

export type State = {
  selected: number;
  currentDevice: Device;
  deviceList: Array<Device>;
};

/**
 * A connected keyboard, as the editors see it: they send Focus-style commands
 * ("keymap.custom ...") and ViaKeyboard answers them over VIA.
 */
class Device {
  type: "via";
  path: string;
  manufacturer: string;
  serialNumber: string;
  productId: string;
  vendorId: string;
  device: DygmaDeviceType | undefined;
  port?: ViaKeyboard;
  commands?: { [key: string]: unknown };
  file?: boolean;
  isClosed: boolean;
  isSending: boolean;
  memoryMap: DeviceMap;

  constructor(via: ViaKeyboard) {
    this.type = "via";
    this.path = "";
    this.file = false;
    this.isClosed = true;
    this.isSending = false;
    this.memoryMap = new DeviceMap();
    this.commands = undefined;
    this.manufacturer = via.connectedDevice.device.info.vendor;
    this.serialNumber = via.serialNumber;
    this.productId = String(via.connectedDevice.productId);
    this.vendorId = String(via.connectedDevice.vendorId);
    this.device = { ...via.connectedDevice.device, chipId: via.serialNumber };
    this.port = via;
  }

  async addVia() {
    await this.port.connect();
    this.isClosed = false;
    this.commands = { help: (await this.viaRequest("help")).split(/\r?\n/).filter(v => v.length > 0) };
  }

  async viaRequest(cmd: string, ...args: Array<string>) {
    if (this.port === undefined) throw new Error("Device not connected!");
    const result = await this.port.request(cmd, args);
    log.debug("device.via.request:", cmd, args.length > 0 ? `(${args.length} args)` : "");
    return result;
  }

  async close() {
    try {
      await this.port?.close();
      this.memoryMap = new DeviceMap();
      this.isClosed = true;
      this.port = undefined;
    } catch (error) {
      log.error(error);
    }
  }

  private async send(cmd: string, args: string[]) {
    let result = "";
    this.isSending = true;
    try {
      result = await this.viaRequest(cmd, ...args);
    } catch (error) {
      log.warn("Error when handling request", error);
      result = error;
    }
    this.memoryMap.set(cmd, args.length === 0 ? result : args.join(" "));
    this.isSending = false;
    return result;
  }

  /** A Focus command; reads are cached, and a write that changes nothing is skipped. */
  async command(cmd: string, ...args: Array<string>) {
    if (this.isClosed || this.port === undefined) return undefined;
    if (args.length === 0 && this.memoryMap.has(cmd)) return this.memoryMap.get(cmd);
    if (args.length > 0 && this.memoryMap.isUpdated(cmd, args.join(" "))) return this.memoryMap.get(cmd);
    return this.send(cmd, args);
  }

  async noCacheCommand(cmd: string, ...args: Array<string>) {
    if (this.isClosed || this.port === undefined) return undefined;
    return this.send(cmd, args);
  }

  /** Forgets cached answers: after something else (a backup restore) changed the keyboard. */
  forgetCache() {
    this.memoryMap = new DeviceMap();
  }

  static isDevice = (device: unknown): device is Device => device instanceof Device;
}

export default Device;
