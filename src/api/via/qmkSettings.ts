/* eslint-disable no-bitwise */
/* QMK settings Vial exposes (vial-gui qmk_settings.json, GPL-2.0-or-later).
 * Each setting has a qsid. Integers are little-endian, `width` bytes. Booleans
 * with a `bit` are one bit of their qsid's bitfield; those without are a whole
 * 0/1 byte. Only qsids the keyboard reports are shown. */

export type SettingField =
  | { type: "boolean"; title: string; qsid: number; width?: number; bit?: number; help?: string }
  | { type: "integer"; title: string; qsid: number; width: number; min: number; max: number; unit?: string; help?: string };

export type SettingTab = { name: string; fields: SettingField[] };

export const SETTING_TABS: SettingTab[] = [
  {
    name: "Tap-Hold",
    fields: [
      {
        type: "integer",
        title: "Tapping term",
        qsid: 7,
        min: 0,
        max: 10000,
        width: 2,
        unit: "ms",
        help: "How long a key must be held to count as a hold rather than a tap.",
      },
      {
        type: "boolean",
        title: "Permissive hold",
        qsid: 22,
        help: "A tap-hold key counts as held when another key is tapped while it is down.",
      },
      {
        type: "boolean",
        title: "Hold on other key press",
        qsid: 23,
        help: "A tap-hold key counts as held as soon as another key is pressed.",
      },
      {
        type: "boolean",
        title: "Retro tapping",
        qsid: 24,
        help: "Holding a tap-hold key and releasing it without pressing anything else sends the tap.",
      },
      {
        type: "boolean",
        title: "Chordal hold",
        qsid: 26,
        help: "Tap-hold keys only hold when the other key is on the opposite half.",
      },
      {
        type: "integer",
        title: "Quick tap term",
        qsid: 25,
        min: 0,
        max: 10000,
        width: 2,
        unit: "ms",
        help: "Tap then hold within this time to repeat the tap instead of holding.",
      },
      {
        type: "integer",
        title: "Flow tap",
        qsid: 27,
        min: 0,
        max: 10000,
        width: 2,
        unit: "ms",
        help: "Typing fast, a tap-hold key pressed within this time of the previous key is a tap.",
      },
      { type: "integer", title: "Tap code delay", qsid: 18, min: 0, max: 1000, width: 2, unit: "ms" },
      { type: "integer", title: "Tap hold Caps Lock delay", qsid: 19, min: 0, max: 1000, width: 2, unit: "ms" },
      {
        type: "integer",
        title: "Tapping toggle",
        qsid: 20,
        min: 0,
        max: 100,
        width: 1,
        unit: "taps",
        help: "Taps of a TT() key that toggle its layer.",
      },
      // Older firmware: one bitfield
      { type: "boolean", title: "Permissive hold (legacy)", qsid: 8, bit: 0 },
      { type: "boolean", title: "Ignore mod tap interrupt (legacy)", qsid: 8, bit: 1 },
      { type: "boolean", title: "Tapping force hold (legacy)", qsid: 8, bit: 2 },
      { type: "boolean", title: "Retro tapping (legacy)", qsid: 8, bit: 3 },
    ],
  },
  {
    name: "Combos",
    fields: [
      {
        type: "integer",
        title: "Combo time out",
        qsid: 2,
        min: 0,
        max: 10000,
        width: 2,
        unit: "ms",
        help: "Keys of a combo must be pressed within this time.",
      },
    ],
  },
  {
    name: "One-shot keys",
    fields: [
      { type: "integer", title: "Taps to lock a one-shot key", qsid: 5, min: 0, max: 50, width: 1, unit: "taps" },
      { type: "integer", title: "One-shot time out", qsid: 6, min: 0, max: 60000, width: 2, unit: "ms" },
    ],
  },
  {
    name: "Auto Shift",
    fields: [
      { type: "boolean", title: "Enable", qsid: 3, bit: 0 },
      { type: "boolean", title: "Enable for modifiers", qsid: 3, bit: 1 },
      { type: "integer", title: "Time out", qsid: 4, min: 0, max: 1000, width: 2, unit: "ms" },
      { type: "boolean", title: "Do not Auto Shift special keys", qsid: 3, bit: 2 },
      { type: "boolean", title: "Do not Auto Shift numeric keys", qsid: 3, bit: 3 },
      { type: "boolean", title: "Do not Auto Shift alpha characters", qsid: 3, bit: 4 },
      { type: "boolean", title: "Enable key repeat", qsid: 3, bit: 5 },
      { type: "boolean", title: "Disable key repeat when time out is exceeded", qsid: 3, bit: 6 },
    ],
  },
  {
    name: "Grave Escape",
    fields: [
      { type: "boolean", title: "Always send Escape if Alt is pressed", qsid: 1, bit: 0 },
      { type: "boolean", title: "Always send Escape if Control is pressed", qsid: 1, bit: 1 },
      { type: "boolean", title: "Always send Escape if GUI is pressed", qsid: 1, bit: 2 },
      { type: "boolean", title: "Always send Escape if Shift is pressed", qsid: 1, bit: 3 },
    ],
  },
  {
    name: "Magic",
    fields: [
      { type: "boolean", title: "Swap Caps Lock and Left Control", qsid: 21, width: 4, bit: 0 },
      { type: "boolean", title: "Treat Caps Lock as Control", qsid: 21, width: 4, bit: 1 },
      { type: "boolean", title: "Swap Left Alt and GUI", qsid: 21, width: 4, bit: 2 },
      { type: "boolean", title: "Swap Right Alt and GUI", qsid: 21, width: 4, bit: 3 },
      { type: "boolean", title: "Disable the GUI keys", qsid: 21, width: 4, bit: 4 },
      { type: "boolean", title: "Swap ` and Escape", qsid: 21, width: 4, bit: 5 },
      { type: "boolean", title: "Swap \\ and Backspace", qsid: 21, width: 4, bit: 6 },
      { type: "boolean", title: "Enable N-key rollover", qsid: 21, width: 4, bit: 7 },
      { type: "boolean", title: "Swap Left Control and GUI", qsid: 21, width: 4, bit: 8 },
      { type: "boolean", title: "Swap Right Control and GUI", qsid: 21, width: 4, bit: 9 },
    ],
  },
  {
    name: "Mouse keys",
    fields: [
      { type: "integer", title: "Delay before the cursor moves", qsid: 9, min: 0, max: 10000, width: 2, unit: "ms" },
      { type: "integer", title: "Time between cursor movements", qsid: 10, min: 0, max: 10000, width: 2, unit: "ms" },
      { type: "integer", title: "Step size", qsid: 11, min: 0, max: 1000, width: 2 },
      { type: "integer", title: "Maximum cursor speed", qsid: 12, min: 0, max: 1000, width: 2 },
      { type: "integer", title: "Time to maximum cursor speed", qsid: 13, min: 0, max: 1000, width: 2 },
      { type: "integer", title: "Delay before the wheel moves", qsid: 14, min: 0, max: 10000, width: 2, unit: "ms" },
      { type: "integer", title: "Time between wheel movements", qsid: 15, min: 0, max: 10000, width: 2, unit: "ms" },
      { type: "integer", title: "Maximum scroll steps per action", qsid: 16, min: 0, max: 1000, width: 2 },
      { type: "integer", title: "Time to maximum scroll speed", qsid: 17, min: 0, max: 1000, width: 2 },
    ],
  },
];

const FIELDS = SETTING_TABS.flatMap(t => t.fields);

/** Bytes a qsid's value takes. */
export const qsidWidth = (qsid: number): number => {
  const f = FIELDS.find(x => x.qsid === qsid);
  if (!f) return 0;
  return f.type === "integer" ? f.width : (f.width ?? 1);
};

export const isKnownQsid = (qsid: number) => qsidWidth(qsid) > 0;

export const encodeSetting = (qsid: number, value: number): number[] =>
  Array.from({ length: qsidWidth(qsid) }, (_, i) => (value >>> (8 * i)) & 0xff);

export const decodeSetting = (qsid: number, bytes: ArrayLike<number>): number => {
  let v = 0;
  for (let i = qsidWidth(qsid) - 1; i >= 0; i -= 1) v = v * 256 + bytes[i];
  return v;
};

/** A field's value inside its qsid's value. */
export const fieldValue = (field: SettingField, qsidValue: number): number | boolean => {
  if (field.type === "integer") return qsidValue;
  if (field.bit === undefined) return qsidValue !== 0;
  return ((qsidValue >>> field.bit) & 1) === 1;
};

/** The qsid's value with one field changed. */
export const withField = (field: SettingField, qsidValue: number, value: number | boolean): number => {
  if (field.type === "integer") return Math.max(field.min, Math.min(field.max, Math.round(Number(value) || 0)));
  if (field.bit === undefined) return value ? 1 : 0;
  const mask = 1 << field.bit;
  return value ? (qsidValue | mask) >>> 0 : (qsidValue & ~mask) >>> 0;
};
