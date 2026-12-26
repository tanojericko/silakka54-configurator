/* eslint-disable no-bitwise */
import { describe, it, expect, beforeEach, vi } from "vitest";
import ViaKeyboard, { ViaHIDDevice } from "./ViaKeyboard";
import { GRID_TO_MATRIX, COLUMNS, MATRIX_COLS, MATRIX_ROWS } from "../hardware-silakka54/layout";

vi.mock("electron-log/renderer", () => ({ default: { info: vi.fn(), warn: vi.fn(), debug: vi.fn() } }));
vi.mock("../hardware-silakka54/components/Keymap", () => ({ default: (): null => null }));

const LAYERS = 8;

/* The Silakka54 vial keymap, layer 0, as LAYOUT() lists it (QMK codes). */
const KC = {
  ESC: 0x29,
  TAB: 0x2b,
  LCTL: 0xe0,
  LSFT: 0xe1,
  MINS: 0x2d,
  BSPC: 0x2a,
  QUOT: 0x34,
  RSFT: 0xe5,
  LGUI: 0xe3,
  SPC: 0x2c,
  ENT: 0x28,
  RCTL: 0xe4,
  RALT: 0xe6,
  SCLN: 0x33,
  COMM: 0x36,
  DOT: 0x37,
  SLSH: 0x38,
};
const MO1 = 0x5221;

/* A VIA keyboard with a 10x6 matrix: answers the commands ViaKeyboard sends. */
class FakeVia {
  eeprom = new Uint8Array(LAYERS * MATRIX_ROWS * MATRIX_COLS * 2);
  sets: number[][] = [];

  compiled = new Uint8Array(0); // the keymap in the firmware's flash, for reset

  // Vial lock, as quantum/vial.c: unlock keys (0,0) and (0,1), 50 ticks while held
  unlocked = false;
  unlockInProgress = false;
  unlockCounter = 50;
  pressed = new Set<string>();

  // Macros (count 4, 64-byte buffer), dynamic entries and settings, as quantum/via.c and vial.c
  macroBuffer = new Uint8Array(64);
  tapDance: number[][] = Array.from({ length: 4 }, () => Array(10).fill(0));
  combos: number[][] = Array.from({ length: 8 }, () => Array(10).fill(0));
  keyOverrides: number[][] = Array.from({ length: 2 }, () => Array(10).fill(0));
  settings = new Map<number, number[]>([
    [7, [200, 0]],
    [22, [0]],
    [26, [1]],
  ]);
  opened = false;
  listeners: Array<(e: { data: DataView }) => void> = [];
  vendorId = 0xfeed;
  productId = 0x1212;
  productName = "silakka54";
  collections = [{ usagePage: 0xff60, usage: 0x61 }];

  setKey(l: number, r: number, c: number, q: number) {
    const i = ((l * MATRIX_ROWS + r) * MATRIX_COLS + c) * 2;
    this.eeprom[i] = q >> 8;
    this.eeprom[i + 1] = q & 0xff;
  }

  getKey(l: number, r: number, c: number) {
    const i = ((l * MATRIX_ROWS + r) * MATRIX_COLS + c) * 2;
    return (this.eeprom[i] << 8) | this.eeprom[i + 1];
  }

  open = async () => {
    this.opened = true;
  };

  close = async () => {
    this.opened = false;
  };

  addEventListener = (_: string, fn: (e: { data: DataView }) => void) => this.listeners.push(fn);

  removeEventListener = (_: string, fn: (e: { data: DataView }) => void) => {
    this.listeners = this.listeners.filter(l => l !== fn);
  };

  sendReport = async (_id: number, data: Uint8Array) => {
    const resp = new Uint8Array(32);
    resp.set(data);
    switch (data[0]) {
      case 0x01:
        resp[1] = 0;
        resp[2] = 9;
        break;
      case 0xfe:
        switch (data[1]) {
          case 0x00: // get keyboard id: protocol 6, uid 0102030405060708
            resp.set([6, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
            break;
          case 0x05: // unlock status
            resp.fill(0xff);
            resp.set([this.unlocked ? 1 : 0, this.unlockInProgress ? 1 : 0, 0, 0, 0, 1]);
            break;
          case 0x06:
            this.unlockInProgress = true;
            this.unlockCounter = 50;
            break;
          case 0x07: {
            if (this.unlockInProgress) {
              const holding = this.pressed.has("0,0") && this.pressed.has("0,1");
              if (holding) {
                this.unlockCounter -= 1;
                if (this.unlockCounter === 0) {
                  this.unlockInProgress = false;
                  this.unlocked = true;
                }
              } else this.unlockCounter = 50;
            }
            resp.set([this.unlocked ? 1 : 0, this.unlockInProgress ? 1 : 0, this.unlockCounter]);
            break;
          }
          case 0x08:
            this.unlocked = false;
            break;
          case 0x09: {
            // query: qsids greater than msg[2..3], then 0xFFFF
            const gt = data[2] | (data[3] << 8);
            resp.fill(0xff);
            [...this.settings.keys()].filter(q => q > gt).forEach((q, i) => resp.set([q & 0xff, q >> 8], i * 2));
            break;
          }
          case 0x0a: {
            const v = this.settings.get(data[2] | (data[3] << 8));
            resp[0] = v ? 0 : 0xff;
            if (v) resp.set(v, 1);
            break;
          }
          case 0x0b: {
            const q = data[2] | (data[3] << 8);
            const v = this.settings.get(q);
            if (v) this.settings.set(q, Array.from(data.slice(4, 4 + v.length)));
            resp[0] = v ? 0 : 0xff;
            break;
          }
          case 0x0d: {
            const lists: { [op: number]: number[][] } = { 1: this.tapDance, 3: this.combos, 5: this.keyOverrides };
            if (data[2] === 0x00) {
              resp.fill(0);
              resp.set([this.tapDance.length, this.combos.length, this.keyOverrides.length, 0]);
            } else if (data[2] % 2 === 1) {
              const e = lists[data[2]][data[3]];
              resp[0] = e ? 0 : 1;
              if (e) resp.set(e, 1);
            } else {
              const list = lists[data[2] - 1];
              resp[0] = list[data[3]] ? 0 : 1;
              if (list[data[3]]) list[data[3]] = Array.from(data.slice(4, 14));
            }
            break;
          }
          default:
            resp[0] = 0xff;
        }
        break;
      case 0x02: // get keyboard value
        if (data[1] === 0x03 && this.unlocked) {
          for (let r = 0; r < MATRIX_ROWS; r += 1) {
            let v = 0;
            for (let c = 0; c < MATRIX_COLS; c += 1) if (this.pressed.has(`${r},${c}`)) v |= 1 << c;
            resp[2 + r] = v;
          }
        }
        break;
      case 0x11:
        resp[1] = LAYERS;
        break;
      case 0x0c:
        resp[1] = 4;
        break;
      case 0x06: // dynamic_keymap_reset: layers from the compiled keymap, Vial data to defaults
        this.eeprom.set(this.compiled);
        this.tapDance = this.tapDance.map(() => [0, 0, 0, 0, 0, 0, 0, 0, 200, 0]);
        this.combos = this.combos.map(() => Array(10).fill(0));
        this.keyOverrides = this.keyOverrides.map(() => Array(10).fill(0));
        this.settings = new Map([
          [7, [200, 0]],
          [22, [0]],
          [26, [1]],
        ]);
        break;
      case 0x10:
        this.macroBuffer.fill(0);
        break;
      case 0x0d:
        resp[1] = 0;
        resp[2] = this.macroBuffer.length;
        break;
      case 0x0e: {
        const off = (data[1] << 8) | data[2];
        resp.set(this.macroBuffer.slice(off, off + data[3]), 4);
        break;
      }
      case 0x0f: {
        if (!this.unlocked) break; // Vial: ignored while locked (echoed back)
        const off = (data[1] << 8) | data[2];
        this.macroBuffer.set(data.slice(4, 4 + data[3]), off);
        break;
      }
      case 0x12: {
        const offset = (data[1] << 8) | data[2];
        resp.set(this.eeprom.slice(offset, offset + data[3]), 4);
        break;
      }
      case 0x05:
        this.sets.push([data[1], data[2], data[3], (data[4] << 8) | data[5]]);
        this.setKey(data[1], data[2], data[3], (data[4] << 8) | data[5]);
        break;
      default:
        resp[0] = 0xff;
    }
    setTimeout(() => this.listeners.forEach(l => l({ data: new DataView(resp.buffer) })), 0);
  };
}

const loadDefaultKeymap = (fake: FakeVia) => {
  // left half rows 0-3 col 0..5, right half rows 5-8 with mirrored columns
  const left = [
    [KC.ESC, 0x1e, 0x1f, 0x20, 0x21, 0x22],
    [KC.TAB, 0x14, 0x1a, 0x08, 0x15, 0x17],
    [KC.LCTL, 0x04, 0x16, 0x07, 0x09, 0x0a],
    [KC.LSFT, 0x1d, 0x1b, 0x06, 0x19, 0x05],
  ];
  const right = [
    [0x23, 0x24, 0x25, 0x26, 0x27, KC.MINS],
    [0x1c, 0x18, 0x0c, 0x12, 0x13, KC.BSPC],
    [0x0b, 0x0d, 0x0e, 0x0f, KC.SCLN, KC.QUOT],
    [0x11, 0x10, KC.COMM, KC.DOT, KC.SLSH, KC.RSFT],
  ];
  left.forEach((row, r) => row.forEach((q, c) => fake.setKey(0, r, c, q)));
  right.forEach((row, r) => row.forEach((q, i) => fake.setKey(0, r + 5, 5 - i, q)));
  [KC.LGUI, MO1, KC.SPC].forEach((q, i) => fake.setKey(0, 4, 3 + i, q));
  [KC.ENT, KC.RCTL, KC.RALT].forEach((q, i) => fake.setKey(0, 9, 5 - i, q));
  for (let l = 1; l < LAYERS; l += 1)
    for (let r = 0; r < MATRIX_ROWS; r += 1) for (let c = 0; c < MATRIX_COLS; c += 1) fake.setKey(l, r, c, 0x0001);
};

describe("ViaKeyboard on a Silakka54", () => {
  let fake: FakeVia;
  let via: ViaKeyboard;
  const grid = (r: number, c: number) => r * COLUMNS + c;

  beforeEach(async () => {
    fake = new FakeVia();
    loadDefaultKeymap(fake);
    fake.compiled = fake.eeprom.slice();
    const { default: Silakka54 } = await import("../hardware-silakka54");
    const dev = fake as unknown as ViaHIDDevice;
    dev.device = Silakka54;
    via = new ViaKeyboard(dev);
    expect(await via.probe()).toBe(true);
  });

  it("identifies the keyboard by its Vial uid", () => {
    expect(via.serialNumber).toBe("via-0102030405060708");
    expect(via.layerCount).toBe(LAYERS);
    expect(via.vialProtocol).toBe(6);
  });

  it("lays the keymap out on Bazecor's grid, left to right as the user sees it", async () => {
    const codes = (await via.request("keymap.custom", [])).split(" ").map(Number);
    expect(codes).toHaveLength(LAYERS * 60);
    expect(codes[grid(0, 0)]).toBe(KC.ESC);
    expect(codes[grid(0, 5)]).toBe(0x22); // 5
    expect(codes[grid(0, 6)]).toBe(0x23); // 6: inner right key
    expect(codes[grid(0, 11)]).toBe(KC.MINS);
    expect(codes[grid(3, 11)]).toBe(KC.RSFT);
    expect(codes[grid(4, 3)]).toBe(KC.LGUI);
    expect(codes[grid(4, 4)]).toBe(17451); // MO(1) -> "Shift to layer 2"
    expect(codes[grid(4, 6)]).toBe(KC.ENT);
    expect(codes[grid(4, 8)]).toBe(KC.RALT);
    expect(codes[grid(4, 0)]).toBe(0); // no key there
    expect(codes[60 + grid(1, 1)]).toBe(65535); // layer 2 is transparent
  });

  it("writes back only the keys that changed, at their matrix position", async () => {
    const codes = (await via.request("keymap.custom", [])).split(" ").map(Number);
    codes[grid(2, 7)] = 51474 + 0x0d; // right home row J -> "Layer #2 / J" = LT(1, KC_J)
    codes[60 + grid(0, 0)] = 0x0100 | 0x06; // layer 2 ESC spot -> Ctrl+C
    await via.request("keymap.custom", codes.map(String));
    expect(fake.sets).toEqual([
      [0, 7, 4, 0x410d],
      [1, 0, 0, 0x0106],
    ]);
    // and a second save with nothing new sends nothing
    fake.sets = [];
    await via.request("keymap.custom", codes.map(String));
    expect(fake.sets).toEqual([]);
  });

  it("leaves a QMK-only key alone when the user doesn't touch it", async () => {
    fake.setKey(0, 0, 0, 0x7c00); // QK_BOOT on ESC
    const codes = (await via.request("keymap.custom", [])).split(" ").map(Number);
    expect(codes[grid(0, 0)]).toBeGreaterThanOrEqual(0xe000);
    codes[grid(0, 1)] = 0x1e | 0x0800; // shift+1 on the "1" key
    await via.request("keymap.custom", codes.map(String));
    expect(fake.sets).toEqual([[0, 0, 1, 0x021e]]);
    expect(fake.getKey(0, 0, 0)).toBe(0x7c00);
  });

  it("reads the unlock keys and unlocks after they are held", async () => {
    const status = await via.unlockStatus();
    expect(status).toEqual({
      unlocked: false,
      inProgress: false,
      keys: [
        [0, 0],
        [0, 1],
      ],
    });
    await via.unlockStart();
    expect((await via.unlockPoll()).counter).toBe(50); // keys not held yet
    fake.pressed.add("0,0");
    fake.pressed.add("0,1");
    let progress = await via.unlockPoll();
    expect(progress.counter).toBe(49);
    while (!progress.unlocked) progress = await via.unlockPoll(); // eslint-disable-line no-await-in-loop
    expect(progress).toEqual({ unlocked: true, inProgress: false, counter: 0 });
    await via.lock();
    expect((await via.unlockStatus()).unlocked).toBe(false);
  });

  it("reads the switch matrix once unlocked, nothing while locked", async () => {
    fake.pressed.add("7,4"); // right home row, J
    fake.pressed.add("4,5"); // left thumb, space
    const locked = await via.readMatrix();
    expect(locked.flat().some(Boolean)).toBe(false);
    fake.unlocked = true;
    const m = await via.readMatrix();
    expect(m).toHaveLength(MATRIX_ROWS);
    expect(m[7][4]).toBe(true);
    expect(m[4][5]).toBe(true);
    expect(m.flat().filter(Boolean)).toHaveLength(2);
  });

  it("reads and writes macros, refusing quietly while locked", async () => {
    expect((await via.readMacros()).macros).toEqual([[], [], [], []]);
    const macros = [[{ type: "text" as const, text: "hi" }], [], [{ type: "tap" as const, keys: [0x04] }], []];
    await expect(via.writeMacros(macros)).rejects.toThrow(/unlocked/);
    fake.unlocked = true;
    await via.writeMacros(macros);
    expect((await via.readMacros()).macros).toEqual(macros);
  });

  it("reads and writes tap dance, combos and settings", async () => {
    expect(await via.entryCounts()).toEqual({ tapDance: 4, combo: 8, keyOverride: 2, altRepeat: 0 });
    const td = { onTap: 0x04, onHold: 0xe0, onDoubleTap: 0x05, onTapHold: 0x7c00, tappingTerm: 250 };
    await via.setTapDance(1, td);
    expect(await via.getTapDance(1)).toEqual(td);
    expect(fake.tapDance[1]).toEqual([0x04, 0, 0xe0, 0, 0x05, 0, 0x00, 0x7c, 250, 0]);
    const combo = { keys: [0x04, 0x05, 0, 0] as [number, number, number, number], output: 0x29 };
    await via.setCombo(3, combo);
    expect(await via.getCombo(3)).toEqual(combo);
    expect(await via.supportedSettings()).toEqual([7, 22, 26]);
    expect(await via.getSetting(7)).toBe(200);
    await via.setSetting(7, 300);
    expect(fake.settings.get(7)).toEqual([300 & 0xff, 300 >> 8]);
    await expect(via.getTapDance(9)).rejects.toThrow(/refused/);
  });

  it("backs up everything and restores only what differs", async () => {
    const { readBackup, restoreBackup } = await import("./backup");
    fake.unlocked = true;
    const original = await readBackup(via, ["Base"]);
    expect(original.layout[0][0][0]).toBe(KC.ESC);
    expect(original.layout[0][4][0]).toBe(-1); // no key at matrix (4,0)
    expect(original.uid).toBe(BigInt("0x0807060504030201"));
    expect(original.settings).toEqual({ 7: 200, 22: 0, 26: 1 });

    const changed = JSON.parse(JSON.stringify({ ...original, uid: undefined }));
    changed.layout[0][0][0] = 0x2b; // ESC -> TAB
    changed.macros = [[{ type: "text", text: "x" }]];
    changed.tapDance[0] = { onTap: 0x04, onHold: 0, onDoubleTap: 0, onTapHold: 0, tappingTerm: 0 };
    changed.settings[7] = 180;
    fake.sets = [];
    const summary = await restoreBackup(via, changed, true);
    expect(summary).toEqual({ keys: 1, macros: true, tapDance: 1, combos: 0, keyOverrides: 0, settings: 1 });
    expect(fake.sets).toEqual([[0, 0, 0, 0x2b]]);
    expect((await via.readMacros()).macros[0]).toEqual([{ type: "text", text: "x" }]);
    // restoring the same again writes nothing
    expect(await restoreBackup(via, changed, true)).toEqual({
      keys: 0,
      macros: false,
      tapDance: 0,
      combos: 0,
      keyOverrides: 0,
      settings: 0,
    });
  });

  it("resets only the keymap, keeping tap dance, combos, settings and macros", async () => {
    const { resetKeymapOnly } = await import("./backup");
    fake.unlocked = true;
    fake.setKey(0, 0, 0, 0x2b); // ESC spot changed to TAB
    const td = { onTap: 0x04, onHold: 0xe0, onDoubleTap: 0, onTapHold: 0, tappingTerm: 180 };
    await via.setTapDance(0, td);
    await via.setCombo(0, { keys: [0x0d, 0x0e, 0, 0], output: 0x29 });
    await via.setSetting(7, 250);
    await via.writeMacros([[{ type: "text", text: "hi" }], [], [], []]);
    await resetKeymapOnly(via);
    expect(fake.getKey(0, 0, 0)).toBe(KC.ESC); // back to the default
    expect(await via.getTapDance(0)).toEqual(td);
    expect((await via.getCombo(0)).output).toBe(0x29);
    expect(await via.getSetting(7)).toBe(250);
    expect((await via.readMacros()).macros[0]).toEqual([{ type: "text", text: "hi" }]);
  });

  it("resets everything", async () => {
    const { resetEverything } = await import("./backup");
    fake.unlocked = true;
    fake.setKey(0, 0, 0, 0x2b);
    await via.setCombo(0, { keys: [0x0d, 0x0e, 0, 0], output: 0x29 });
    await via.setSetting(7, 250);
    await via.writeMacros([[{ type: "text", text: "hi" }], [], [], []]);
    await resetEverything(via);
    expect(fake.getKey(0, 0, 0)).toBe(KC.ESC);
    expect((await via.getCombo(0)).output).toBe(0);
    expect(await via.getSetting(7)).toBe(200);
    expect((await via.readMacros()).macros).toEqual([[], [], [], []]);
  });

  it("maps every grid key to a unique matrix position", () => {
    const used = GRID_TO_MATRIX.filter(Boolean).map(p => p.join(","));
    expect(used).toHaveLength(54);
    expect(new Set(used).size).toBe(54);
  });
});
