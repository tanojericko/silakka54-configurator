/* eslint-disable no-bitwise */
/* Bazecor -- QMK keyboards through VIA / Vial.
 *
 * A QMK keyboard with VIA (or Vial) exposes a raw HID interface: usage page
 * 0xFF60, usage 0x61, 32-byte reports without a report ID. Bazecor talks to
 * Dygma keyboards in Kaleidoscope's Focus text protocol ("keymap.custom ...").
 * This class answers those Focus commands by translating them to VIA
 * requests, so everything above the Device class works unchanged.
 */
import log from "electron-log/renderer";
import { DygmaDeviceType } from "@Renderer/types/dygmaDefs";
import { kaleidoscopeToQmk, qmkToKaleidoscope, resetQmkPool } from "./keycodes";
import { VIA_USB_IDS } from "./viaIds";

export const VIA_USAGE_PAGE = 0xff60;
export const VIA_USAGE = 0x61;
const REPORT_SIZE = 32;
const TIMEOUT_MS = 1500;

/* VIA command ids (quantum/via.h) */
const CMD = {
  GET_PROTOCOL_VERSION: 0x01,
  GET_KEYBOARD_VALUE: 0x02,
  DYNAMIC_KEYMAP_SET_KEYCODE: 0x05,
  DYNAMIC_KEYMAP_GET_LAYER_COUNT: 0x11,
  DYNAMIC_KEYMAP_GET_BUFFER: 0x12,
  VIAL_PREFIX: 0xfe,
  UNHANDLED: 0xff,
} as const;
const VIAL = {
  GET_KEYBOARD_ID: 0x00,
  GET_UNLOCK_STATUS: 0x05,
  UNLOCK_START: 0x06,
  UNLOCK_POLL: 0x07,
  LOCK: 0x08,
} as const;
/* Sub-command of GET_KEYBOARD_VALUE: the state of every switch */
const SWITCH_MATRIX_STATE = 0x03;
/* Vial counts this many 100 ms ticks of the unlock keys held (quantum/vial.c) */
export const VIAL_UNLOCK_COUNTER_MAX = 50;

export type UnlockStatus = {
  unlocked: boolean;
  inProgress: boolean;
  /* matrix positions [row, col] to hold to unlock */
  keys: Array<[number, number]>;
};

export type UnlockProgress = {
  unlocked: boolean;
  inProgress: boolean;
  /* ticks left: VIAL_UNLOCK_COUNTER_MAX when not held, 0 when done */
  counter: number;
};

/* Bazecor shows this many palette colours. */
const PALETTE_COLORS = 16;

class ViaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ViaError";
  }
}

/** The Silakka54-style description a VIA hardware definition carries. */
export type ViaLayout = {
  matrixRows: number;
  matrixCols: number;
  /* Bazecor grid index (row * columns + col) -> [matrix row, matrix col], or null for an empty spot */
  gridToMatrix: Array<[number, number] | null>;
};

export type ViaDeviceType = DygmaDeviceType & { via: ViaLayout };

export const isViaDevice = (device: DygmaDeviceType | undefined): device is ViaDeviceType =>
  device !== undefined && "via" in device;

export interface ViaHIDDevice extends HIDDevice {
  device?: ViaDeviceType;
}

class ViaKeyboard {
  connectedDevice: ViaHIDDevice;
  serialNumber: string;
  protocolVersion = 0;
  vialProtocol = -1;
  layerCount = 0;

  private queue: Promise<unknown> = Promise.resolve();
  private keymapCache: number[][] | undefined; // Kaleidoscope codes, [layer][grid index], as last read/written
  private palette: string;
  private colormap: string | undefined;

  constructor(device: ViaHIDDevice) {
    this.connectedDevice = device;
    this.serialNumber = "";
    this.palette = Array(PALETTE_COLORS * 3)
      .fill("0")
      .join(" ");
  }

  private static instances = new WeakMap<HIDDevice, ViaKeyboard>();

  /** The one ViaKeyboard of a HID device: a second one would interleave its requests with the first. */
  static of = (device: ViaHIDDevice): ViaKeyboard => {
    let via = ViaKeyboard.instances.get(device);
    if (!via) {
      via = new ViaKeyboard(device);
      ViaKeyboard.instances.set(device, via);
    }
    return via;
  };

  /**
   * Browsers only list HID devices the user has picked once in their device chooser
   * (Electron grants them without asking). Must run from a click: it opens the chooser.
   */
  static requestPermission = async (): Promise<void> => {
    if (!navigator.hid?.requestDevice) return;
    try {
      const picked = await navigator.hid.requestDevice({
        filters: VIA_USB_IDS.map(id => ({ ...id, usagePage: VIA_USAGE_PAGE, usage: VIA_USAGE })),
      });
      log.info("VIA keyboards picked:", picked.length);
    } catch (error) {
      log.info("VIA device chooser closed", error);
    }
  };

  /** Granted HID devices that are a known VIA keyboard's raw interface. */
  static getDevices = async (viaHardware: ViaDeviceType[]): Promise<ViaHIDDevice[]> => {
    const granted = await navigator.hid.getDevices();
    const found: ViaHIDDevice[] = [];
    granted.forEach(dev => {
      const hw = viaHardware.find(h => h.usb.vendorId === dev.vendorId && h.usb.productId === dev.productId);
      const isRaw = dev.collections.some(c => c.usagePage === VIA_USAGE_PAGE && c.usage === VIA_USAGE);
      if (hw && isRaw) {
        const viaDev: ViaHIDDevice = dev;
        viaDev.device = hw;
        found.push(viaDev);
      }
    });
    log.info("VIA keyboards found:", found.length);
    return found;
  };

  get layout(): ViaLayout {
    return (this.connectedDevice.device as ViaDeviceType).via;
  }

  private get hw(): ViaDeviceType {
    return this.connectedDevice.device as ViaDeviceType;
  }

  isOpen = () => this.connectedDevice?.opened === true;

  open = async () => {
    if (!this.isOpen()) await this.connectedDevice.open();
  };

  connect = async () => {
    await this.open();
  };

  close = async () => {
    this.keymapCache = undefined;
    resetQmkPool();
    if (this.isOpen()) await this.connectedDevice.close();
  };

  /** Opens the device and reads its identity. False if it doesn't answer like a VIA keyboard. */
  probe = async (): Promise<boolean> => {
    // Already identified: don't talk to a keyboard that may be in use
    if (this.serialNumber && this.layerCount > 0) return true;
    try {
      await this.open();
      const proto = await this.send([CMD.GET_PROTOCOL_VERSION]);
      this.protocolVersion = (proto[1] << 8) | proto[2];
      const vial = await this.send([CMD.VIAL_PREFIX, VIAL.GET_KEYBOARD_ID]);
      if (vial[0] !== CMD.UNHANDLED) {
        this.vialProtocol = vial[0] | (vial[1] << 8) | (vial[2] << 16) | (vial[3] << 24);
        const uid = Array.from(vial.slice(4, 12))
          .map(b => b.toString(16).padStart(2, "0"))
          .join("");
        this.serialNumber = `via-${uid}`;
      }
      if (!this.serialNumber) {
        // Plain VIA has no unique id; the USB serial (QMK sets one) is the next best thing
        const usb = `${this.connectedDevice.vendorId.toString(16)}${this.connectedDevice.productId.toString(16)}`;
        this.serialNumber = `via-${usb}-${this.connectedDevice.productName}`.replace(/\s/g, "");
      }
      const layers = await this.send([CMD.DYNAMIC_KEYMAP_GET_LAYER_COUNT]);
      [, this.layerCount] = layers;
      log.info(
        `VIA keyboard ${this.connectedDevice.productName}: VIA protocol ${this.protocolVersion}, Vial protocol ${this.vialProtocol}, ${this.layerCount} layers, id ${this.serialNumber}`,
      );
      if (this.vialProtocol >= 0 && this.vialProtocol < 6) {
        log.warn("Vial protocol < 6 uses the pre-0.19 QMK keycodes; keys outside the basic range may show wrongly");
      }
      return this.layerCount > 0;
    } catch (error) {
      log.warn("VIA probe failed", error);
      return false;
    }
  };

  /** One VIA request/response, serialised: VIA answers in the order it is asked. */
  send = (bytes: number[]): Promise<Uint8Array> => {
    const run = () =>
      new Promise<Uint8Array>((resolve, reject) => {
        const report = new Uint8Array(REPORT_SIZE);
        report.set(bytes.slice(0, REPORT_SIZE));
        let timer: ReturnType<typeof setTimeout>;
        const onReport = (event: HIDInputReportEvent) => {
          const data = new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength);
          // Requests are serialised, so the next report is the answer. Not matched on the command id:
          // VIA echoes it (or answers 0xFF), but Vial's own commands overwrite it with their data
          clearTimeout(timer);
          this.connectedDevice.removeEventListener("inputreport", onReport);
          resolve(data.slice());
        };
        timer = setTimeout(() => {
          this.connectedDevice.removeEventListener("inputreport", onReport);
          reject(new ViaError(`VIA command 0x${bytes[0].toString(16)} timed out`));
        }, TIMEOUT_MS);
        this.connectedDevice.addEventListener("inputreport", onReport);
        this.connectedDevice.sendReport(0, report).catch(err => {
          clearTimeout(timer);
          this.connectedDevice.removeEventListener("inputreport", onReport);
          reject(err);
        });
      });
    const result = this.queue.then(run, run);
    this.queue = result.catch((): undefined => undefined);
    return result;
  };

  /* ---------- Vial unlock and switch matrix ---------- */

  /** Plain VIA keyboards have no lock; Vial ones start locked after every power-up. */
  get hasVialLock() {
    return this.vialProtocol >= 0;
  }

  unlockStatus = async (): Promise<UnlockStatus> => {
    if (!this.hasVialLock) return { unlocked: true, inProgress: false, keys: [] };
    const r = await this.send([CMD.VIAL_PREFIX, VIAL.GET_UNLOCK_STATUS]);
    const keys: Array<[number, number]> = [];
    // Pairs of [row, col] from byte 2, the rest is 0xFF
    for (let i = 2; i + 1 < r.length && r[i] !== 0xff; i += 2) keys.push([r[i], r[i + 1]]);
    return { unlocked: r[0] === 1, inProgress: r[1] === 1, keys };
  };

  /** Starts an unlock: the keys from unlockStatus() must then be held while unlockPoll() runs every 100+ ms. */
  unlockStart = async () => {
    await this.send([CMD.VIAL_PREFIX, VIAL.UNLOCK_START]);
  };

  unlockPoll = async (): Promise<UnlockProgress> => {
    const r = await this.send([CMD.VIAL_PREFIX, VIAL.UNLOCK_POLL]);
    return { unlocked: r[0] === 1, inProgress: r[1] === 1, counter: r[2] };
  };

  lock = async () => {
    if (this.hasVialLock) await this.send([CMD.VIAL_PREFIX, VIAL.LOCK]);
  };

  /**
   * Which switches are down right now, as [matrix row][matrix col]. Vial answers only once unlocked
   * (locked, it echoes the request back, which reads as "nothing pressed").
   */
  readMatrix = async (): Promise<boolean[][]> => {
    const { matrixRows, matrixCols } = this.layout;
    const bytesPerRow = Math.ceil(matrixCols / 8);
    const r = await this.send([CMD.GET_KEYBOARD_VALUE, SWITCH_MATRIX_STATE]);
    return Array.from({ length: matrixRows }, (_, row) => {
      // Rows from byte 2, most significant byte first; bit c is column c
      const start = 2 + row * bytesPerRow;
      let value = 0;
      for (let b = 0; b < bytesPerRow; b += 1) value = (value << 8) | r[start + b];
      return Array.from({ length: matrixCols }, (__, col) => ((value >> col) & 1) === 1);
    });
  };

  /* ---------- keymap ---------- */

  private get gridSize() {
    return this.hw.keyboard.rows * this.hw.keyboard.columns;
  }

  /** Reads the whole dynamic keymap, as QMK codes [layer][row][col]. */
  private readQmkKeymap = async (): Promise<number[][][]> => {
    const { matrixRows, matrixCols } = this.layout;
    const total = this.layerCount * matrixRows * matrixCols * 2;
    const bytes = new Uint8Array(total);
    const chunk = 28; // 32-byte report minus the 4-byte header
    for (let offset = 0; offset < total; offset += chunk) {
      const size = Math.min(chunk, total - offset);
      // eslint-disable-next-line no-await-in-loop
      const resp = await this.send([CMD.DYNAMIC_KEYMAP_GET_BUFFER, offset >> 8, offset & 0xff, size]);
      bytes.set(resp.slice(4, 4 + size), offset);
    }
    const keymap: number[][][] = [];
    for (let l = 0; l < this.layerCount; l += 1) {
      keymap[l] = [];
      for (let r = 0; r < matrixRows; r += 1) {
        keymap[l][r] = [];
        for (let c = 0; c < matrixCols; c += 1) {
          const i = ((l * matrixRows + r) * matrixCols + c) * 2;
          keymap[l][r][c] = (bytes[i] << 8) | bytes[i + 1];
        }
      }
    }
    return keymap;
  };

  private readKeymap = async (): Promise<number[][]> => {
    const qmk = await this.readQmkKeymap();
    const { gridToMatrix } = this.layout;
    this.keymapCache = qmk.map(layer =>
      Array.from({ length: this.gridSize }, (_, i) => {
        const pos = gridToMatrix[i];
        return pos ? qmkToKaleidoscope(layer[pos[0]][pos[1]]) : 0;
      }),
    );
    return this.keymapCache;
  };

  /** Writes only the keys that differ from what the keyboard holds, one VIA set_keycode each. */
  private writeKeymap = async (codes: number[]) => {
    if (!this.keymapCache) await this.readKeymap();
    const { gridToMatrix } = this.layout;
    let written = 0;
    for (let l = 0; l < this.layerCount; l += 1) {
      for (let i = 0; i < this.gridSize; i += 1) {
        const pos = gridToMatrix[i];
        const next = codes[l * this.gridSize + i];
        // eslint-disable-next-line no-continue
        if (!pos || next === undefined || Number.isNaN(next) || next === this.keymapCache[l][i]) continue;
        let q = kaleidoscopeToQmk(next);
        if (q === undefined) {
          log.warn(`VIA: key ${next} has no QMK equivalent, writing KC_NO at layer ${l} ${pos}`);
          q = 0;
        }
        // eslint-disable-next-line no-await-in-loop
        await this.send([CMD.DYNAMIC_KEYMAP_SET_KEYCODE, l, pos[0], pos[1], q >> 8, q & 0xff]);
        this.keymapCache[l][i] = q === 0 ? 0 : next;
        written += 1;
      }
    }
    log.info(`VIA: wrote ${written} keys`);
  };

  /* ---------- Focus emulation ---------- */

  private static readonly HELP = [
    "help",
    "version",
    "hardware.chip_id",
    "keymap.custom",
    "keymap.default",
    "keymap.onlyCustom",
    "settings.defaultLayer",
    "palette",
    "colormap.map",
    "macros.map",
    "macros.memory",
    "superkeys.map",
  ];

  private colormapSize() {
    const leds = this.hw.keyboard.ledsLeft.length + this.hw.keyboard.ledsRight.length;
    return this.layerCount * leds;
  }

  /** Answers one Focus command the way Kaleidoscope would, as text. */
  request = async (cmd: string, args: string[]): Promise<string> => {
    const writing = args.length > 0;
    switch (cmd) {
      case "help":
        return ViaKeyboard.HELP.join("\r\n");
      case "version":
        // Not a Dygma firmware: no product rule in versionRules.json matches, so
        // the version-gated editors (combos, autoshift ...) stay off
        return `QMK VIA ${this.protocolVersion}${this.vialProtocol >= 0 ? ` Vial ${this.vialProtocol}` : ""}`;
      case "hardware.chip_id":
        return this.serialNumber;
      case "keymap.custom": {
        if (writing) {
          const codes = args.join(" ").split(/\s+/).filter(Boolean).map(Number);
          await this.writeKeymap(codes);
          return "";
        }
        const keymap = await this.readKeymap();
        return keymap.flat().join(" ");
      }
      case "keymap.default":
        return ""; // no read-only default layers: every layer is editable
      case "keymap.onlyCustom":
        return "1";
      case "settings.defaultLayer":
        return "0";
      case "palette":
        // QMK has no per-key colour map Bazecor could edit; kept for the session only
        if (writing) this.palette = args.join(" ");
        return writing ? "" : this.palette;
      case "colormap.map":
        if (writing) this.colormap = args.join(" ");
        if (!this.colormap) this.colormap = Array(this.colormapSize()).fill("0").join(" ");
        return writing ? "" : this.colormap;
      case "macros.map":
        return "0 0";
      case "macros.memory":
        return "0";
      case "superkeys.map":
        return "0 0";
      default:
        log.debug(`VIA: no equivalent for Focus command '${cmd}'`);
        return "";
    }
  };
}

export default ViaKeyboard;
