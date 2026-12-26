/* eslint-disable no-bitwise */
/* Vial macros: the byte format of the firmware's macro buffer (quantum/
 * dynamic_keymap.c, Vial protocol >= 2) and the .vil action lists.
 *
 * The buffer holds every macro one after another, each ended by a 0 byte.
 * Plain bytes are typed as text. 0x01 starts a command:
 *   01 01|02|03 kc        tap / press / release a basic keycode (< 256)
 *   01 05|06|07 lo hi     the same for a 16-bit keycode (little-endian; a code
 *                         whose low byte is 0 is stored as 0xFF00 | high byte)
 *   01 04 d0 d1           wait (d0 - 1) + (d1 - 1) * 255 ms
 * No byte of a command may be 0, since 0 ends the macro. */
import { keycodeName, parseKeycode } from "./qmkNames";

export type MacroAction =
  | { type: "text"; text: string }
  | { type: "tap" | "down" | "up"; keys: number[] }
  | { type: "delay"; ms: number };

export type Macro = MacroAction[];

const PREFIX = 0x01;
const CODE = { tap: 0x01, down: 0x02, up: 0x03, delay: 0x04, extTap: 0x05, extDown: 0x06, extUp: 0x07 } as const;
const BASIC_FOR: { [k in "tap" | "down" | "up"]: number } = { tap: CODE.tap, down: CODE.down, up: CODE.up };
const EXT_FOR: { [k in "tap" | "down" | "up"]: number } = { tap: CODE.extTap, down: CODE.extDown, up: CODE.extUp };
const TYPE_OF: { [code: number]: "tap" | "down" | "up" } = {
  [CODE.tap]: "tap",
  [CODE.down]: "down",
  [CODE.up]: "up",
  [CODE.extTap]: "tap",
  [CODE.extDown]: "down",
  [CODE.extUp]: "up",
};
export const MAX_DELAY_MS = 254 + 254 * 255;

/** Characters a macro can type: the firmware sends text through send_string, which is ASCII. */
export const isTypable = (ch: string) => ch === "\n" || ch === "\t" || (ch >= " " && ch <= "~");

const encodeAction = (a: MacroAction): number[] => {
  if (a.type === "text") {
    return [...a.text].filter(isTypable).map(ch => ch.charCodeAt(0));
  }
  if (a.type === "delay") {
    const ms = Math.max(0, Math.min(MAX_DELAY_MS, Math.round(a.ms)));
    return [PREFIX, CODE.delay, (ms % 255) + 1, Math.floor(ms / 255) + 1];
  }
  const out: number[] = [];
  a.keys.forEach(key => {
    if (key === 0) return; // KC_NO would end the macro
    if (key < 256) out.push(PREFIX, BASIC_FOR[a.type], key);
    else {
      const stored = key % 256 === 0 ? 0xff00 | (key >> 8) : key;
      out.push(PREFIX, EXT_FOR[a.type], stored & 0xff, stored >> 8);
    }
  });
  return out;
};

/** One macro's bytes, without the 0 that ends it. */
export const encodeMacro = (macro: Macro): number[] => macro.flatMap(encodeAction);

/** The whole buffer: every macro followed by a 0. Throws if it does not fit in `size` bytes. */
export const encodeMacros = (macros: Macro[], size: number): Uint8Array => {
  const bytes = macros.flatMap(m => [...encodeMacro(m), 0]);
  if (bytes.length > size) throw new Error(`Macros need ${bytes.length} bytes; the keyboard has room for ${size}`);
  const buffer = new Uint8Array(size);
  buffer.set(bytes);
  return buffer;
};

/** Bytes used by these macros, terminators included. */
export const macrosSize = (macros: Macro[]) => macros.reduce((n, m) => n + encodeMacro(m).length + 1, 0);

const pushKey = (out: Macro, type: "tap" | "down" | "up", key: number) => {
  const last = out[out.length - 1];
  if (last && last.type === type) last.keys.push(key);
  else out.push({ type, keys: [key] });
};

/** One macro's bytes -> actions (as vial-gui's macro_deserialize_v2). */
export const decodeMacro = (data: ArrayLike<number>): Macro => {
  const out: Macro = [];
  let i = 0;
  while (i < data.length) {
    const b = data[i];
    if (b === PREFIX) {
      const act = data[i + 1];
      if (act === undefined) break;
      if (act === CODE.tap || act === CODE.down || act === CODE.up) {
        if (i + 2 >= data.length) break;
        pushKey(out, TYPE_OF[act], data[i + 2]);
        i += 3;
      } else if (act === CODE.extTap || act === CODE.extDown || act === CODE.extUp) {
        if (i + 3 >= data.length) break;
        let key = data[i + 2] | (data[i + 3] << 8);
        if (key > 0xff00) key = (key & 0xff) << 8;
        pushKey(out, TYPE_OF[act], key);
        i += 4;
      } else if (act === CODE.delay) {
        if (i + 3 >= data.length) break;
        out.push({ type: "delay", ms: data[i + 2] - 1 + (data[i + 3] - 1) * 255 });
        i += 4;
      } else i += 2; // malformed: skip, as Vial does
    } else {
      const ch = String.fromCharCode(b);
      const last = out[out.length - 1];
      if (last && last.type === "text") last.text += ch;
      else out.push({ type: "text", text: ch });
      i += 1;
    }
  }
  return out;
};

/** The firmware buffer -> `count` macros. */
export const decodeMacros = (buffer: ArrayLike<number>, count: number): Macro[] => {
  const macros: Macro[] = [];
  let start = 0;
  for (let n = 0; n < count; n += 1) {
    let end = start;
    while (end < buffer.length && buffer[end] !== 0) end += 1;
    macros.push(decodeMacro(Array.prototype.slice.call(buffer, start, end)));
    start = Math.min(end + 1, buffer.length);
  }
  return macros;
};

/* ---------- .vil ---------- */

/** .vil form: ["text", "abc"], ["tap", "KC_A", "KC_B"], ["delay", 100]. */
export const macroToVil = (macro: Macro): unknown[][] =>
  macro.map(a => {
    if (a.type === "text") return ["text", a.text];
    if (a.type === "delay") return ["delay", a.ms];
    return [a.type, ...a.keys.map(keycodeName)];
  });

export const macroFromVil = (actions: unknown): Macro => {
  if (!Array.isArray(actions)) return [];
  const out: Macro = [];
  actions.forEach(act => {
    if (!Array.isArray(act)) return;
    const [tag, ...args] = act;
    if (tag === "text") out.push({ type: "text", text: String(args[0] ?? "") });
    else if (tag === "delay") out.push({ type: "delay", ms: Number(args[0]) || 0 });
    else if (tag === "tap" || tag === "down" || tag === "up")
      out.push({ type: tag, keys: args.map(k => parseKeycode(k as string | number)) });
    // unknown tags are skipped, as Vial does
  });
  return out;
};
