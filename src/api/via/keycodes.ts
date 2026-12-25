/* eslint-disable no-bitwise */
/* Bazecor -- translation between QMK (VIA / Vial) keycodes and the
 * Kaleidoscope keycodes the rest of Bazecor works with.
 *
 * Bazecor's editors, key picker and keymap DB only know Kaleidoscope codes.
 * A QMK keyboard is driven through VIA, which speaks QMK codes (the 16-bit
 * layout of QMK 0.19 and later, i.e. Vial protocol 6+). Every keycode is
 * translated at the boundary, in both directions:
 *
 *   qmkToKaleidoscope: read from the keyboard  -> shown in Bazecor
 *   kaleidoscopeToQmk: chosen in Bazecor       -> written to the keyboard
 *
 * QMK codes that Kaleidoscope has no equivalent for (QK_BOOT, tap dance, Vial
 * macros, TT(), DF(), multi-modifier mod-taps ...) are carried in a private
 * Kaleidoscope range starting at QMK_RANGE_FIRST, so a key Bazecor can't
 * edit still shows a sensible label and round-trips unchanged.
 */

/* ---------- QMK keycode ranges (quantum/keycodes.h, QMK >= 0.19) ---------- */
export const QK = {
  NO: 0x0000,
  TRANSPARENT: 0x0001,
  MODS: 0x0100,
  MODS_MAX: 0x1fff,
  MOD_TAP: 0x2000,
  MOD_TAP_MAX: 0x3fff,
  LAYER_TAP: 0x4000,
  LAYER_TAP_MAX: 0x4fff,
  LAYER_MOD: 0x5000,
  TO: 0x5200,
  MOMENTARY: 0x5220,
  DEF_LAYER: 0x5240,
  TOGGLE_LAYER: 0x5260,
  ONE_SHOT_LAYER: 0x5280,
  ONE_SHOT_MOD: 0x52a0,
  LAYER_TAP_TOGGLE: 0x52c0,
  PERSISTENT_DEF_LAYER: 0x52e0,
  SWAP_HANDS: 0x5600,
  TAP_DANCE: 0x5700,
  MAGIC: 0x7000,
  MIDI: 0x7100,
  SEQUENCER: 0x7200,
  JOYSTICK: 0x7400,
  PROGRAMMABLE_BUTTON: 0x7440,
  AUDIO: 0x7480,
  STENO: 0x74c0,
  MACRO: 0x7700,
  CONNECTION: 0x7780,
  LIGHTING: 0x7800,
  QUANTUM: 0x7c00,
  KB: 0x7e00,
  USER: 0x7e40,
  BOOT: 0x7c00,
  REBOOT: 0x7c01,
  CLEAR_EEPROM: 0x7c03,
  CAPS_WORD_TOGGLE: 0x7c73,
  REPEAT_KEY: 0x7c79,
  LAYER_LOCK: 0x7c7b,
} as const;

/* QMK 5-bit modifier mask, used by QK_MODS, MT() and OSM(). */
const QMK_MOD = { CTRL: 0x01, SHIFT: 0x02, ALT: 0x04, GUI: 0x08, RIGHT: 0x10 } as const;

/* ---------- Kaleidoscope (Bazecor) keycodes ---------- */
export const KC = {
  NO_KEY: 0,
  TRANSPARENT: 65535,
  // modifier flags carried on a plain key
  FLAG_CTRL: 0x0100,
  FLAG_LALT: 0x0200,
  FLAG_RALT: 0x0400,
  FLAG_SHIFT: 0x0800,
  FLAG_GUI: 0x1000,
  LOCK_LAYER: 17408, // toggles a layer: QMK TG()
  SHIFT_TO_LAYER: 17450, // while held: QMK MO()
  MOVE_TO_LAYER: 17492, // QMK TO()
  LAYER_COUNT: 10,
  ONESHOT_MOD: 49153, // + HID modifier index (0 LCtrl ... 7 RGui)
  ONESHOT_LAYER: 49161, // + layer, 0..7
  DUAL_MOD: 49169, // + (modifier index << 8) + tap key
  DUAL_LAYER: 51218, // + (layer << 8) + tap key, layers 0..7
  CAPS_WORD: 54371,
} as const;

/* Kaleidoscope codes reserved for QMK-only keys. Nothing in Bazecor's own key
 * tables uses 0xE000 and above (the highest is CapsWord, 0xD463), except 65535. */
export const QMK_RANGE_FIRST = 0xe000;
export const QMK_RANGE_LAST = 0xfffe;

/* Fixed, reversible segments of the reserved range. Every QMK code inside one
 * of these windows is stored at a stable Kaleidoscope code, so it survives a
 * Bazecor backup and restore. */
const SEGMENTS: Array<{ qmkFirst: number; qmkLast: number; kFirst: number }> = [
  { qmkFirst: 0x5000, qmkLast: 0x52ff, kFirst: 0xe000 }, // layer-mod, TO/MO/DF/TG/OSL/OSM/TT/PDF
  { qmkFirst: 0x5600, qmkLast: 0x57ff, kFirst: 0xe300 }, // swap hands, tap dance
  { qmkFirst: 0x7000, qmkLast: 0x7fff, kFirst: 0xe500 }, // magic ... quantum, kb, user
  { qmkFirst: 0x00a5, qmkLast: 0x00ff, kFirst: 0xf5a5 }, // basic-range system/consumer/mouse keys without a mapping
];
/* Anything else (multi-modifier mod-taps, LT() on layers above 7, right-hand
 * modifier combos ...) gets a code from this pool, for the session only. */
const POOL_FIRST = 0xf600;
const POOL_LAST = QMK_RANGE_LAST;
const pool = new Map<number, number>(); // kaleidoscope -> qmk
const poolReverse = new Map<number, number>(); // qmk -> kaleidoscope

/* QMK basic keys whose HID usage is the code itself: letters, digits,
 * punctuation, F-keys, navigation, keypad, international, modifiers. */
const isHidBasic = (q: number) => (q >= 0x04 && q <= 0xa4) || (q >= 0xe0 && q <= 0xe7);

/* Basic-range QMK keys that are not HID keyboard usages, and their
 * Kaleidoscope equivalents (consumer / system / mouse keys). */
const BASIC_SPECIAL: Array<[number, number]> = [
  [0xa5, 20865], // KC_SYSTEM_POWER  -> Shut down
  [0xa6, 20866], // KC_SYSTEM_SLEEP  -> Sleep
  [0xa8, 19682], // KC_AUDIO_MUTE
  [0xa9, 23785], // KC_AUDIO_VOL_UP
  [0xaa, 23786], // KC_AUDIO_VOL_DOWN
  [0xab, 22709], // KC_MEDIA_NEXT_TRACK
  [0xac, 22710], // KC_MEDIA_PREV_TRACK
  [0xad, 22711], // KC_MEDIA_STOP
  [0xae, 22733], // KC_MEDIA_PLAY_PAUSE
  [0xb0, 22712], // KC_MEDIA_EJECT
  [0xb2, 18834], // KC_CALCULATOR
  [0xbd, 23663], // KC_BRIGHTNESS_UP
  [0xbe, 23664], // KC_BRIGHTNESS_DOWN
  [0xcd, 20481], // KC_MS_UP
  [0xce, 20482], // KC_MS_DOWN
  [0xcf, 20484], // KC_MS_LEFT
  [0xd0, 20488], // KC_MS_RIGHT
  [0xd1, 20545], // KC_MS_BTN1
  [0xd2, 20546], // KC_MS_BTN2
  [0xd3, 20548], // KC_MS_BTN3
  [0xd4, 20552], // KC_MS_BTN4 (back)
  [0xd5, 20560], // KC_MS_BTN5 (forward)
  [0xd9, 20497], // KC_MS_WH_UP
  [0xda, 20498], // KC_MS_WH_DOWN
  [0xdb, 20500], // KC_MS_WH_LEFT
  [0xdc, 20504], // KC_MS_WH_RIGHT
];
const basicQ2K = new Map(BASIC_SPECIAL);
const basicK2Q = new Map(BASIC_SPECIAL.map(([q, k]) => [k, q]));

/* MEH and HYPR are modifier-only QK_MODS codes; Bazecor draws them as
 * Shift+Ctrl+LAlt and Shift+Ctrl+LAlt+LGui. */
const MEH_Q = 0x0700;
const HYPR_Q = 0x0f00;
const MEH_K = 2530;
const HYPR_K = 3043;

/* Index of a single QMK modifier in HID order: 0 LCtrl, 1 LShift, 2 LAlt,
 * 3 LGui, 4 RCtrl, 5 RShift, 6 RAlt, 7 RGui. -1 if the mask holds more than one. */
const qmkModToHidIndex = (mods: number): number => {
  const base = mods & 0x0f;
  const right = mods & QMK_MOD.RIGHT ? 4 : 0;
  switch (base) {
    case QMK_MOD.CTRL:
      return 0 + right;
    case QMK_MOD.SHIFT:
      return 1 + right;
    case QMK_MOD.ALT:
      return 2 + right;
    case QMK_MOD.GUI:
      return 3 + right;
    default:
      return -1;
  }
};

const hidIndexToQmkMod = (index: number): number => {
  const base = [QMK_MOD.CTRL, QMK_MOD.SHIFT, QMK_MOD.ALT, QMK_MOD.GUI][index & 3];
  return index >= 4 ? base | QMK_MOD.RIGHT : base;
};

/* A plain key (HID usage, or a basic-range consumer/mouse key) translated
 * on its own. Returns undefined when Kaleidoscope can't express it. */
const basicQ2KOrUndefined = (q: number): number | undefined => {
  if (q === QK.NO) return KC.NO_KEY;
  if (q === QK.TRANSPARENT) return KC.TRANSPARENT;
  if (isHidBasic(q)) return q;
  return basicQ2K.get(q);
};

const fromPool = (q: number): number => {
  const existing = poolReverse.get(q);
  if (existing !== undefined) return existing;
  const k = POOL_FIRST + pool.size;
  if (k > POOL_LAST) return KC.NO_KEY; // can't happen with a real keymap
  pool.set(k, q);
  poolReverse.set(q, k);
  return k;
};

const toReservedRange = (q: number): number => {
  const seg = SEGMENTS.find(s => q >= s.qmkFirst && q <= s.qmkLast);
  if (seg) return seg.kFirst + (q - seg.qmkFirst);
  return fromPool(q);
};

/** QMK keycode -> Kaleidoscope keycode. Never fails: unknown codes go to the reserved range. */
export const qmkToKaleidoscope = (q: number): number => {
  const basic = basicQ2KOrUndefined(q);
  if (basic !== undefined) return basic;

  // Modifiers carried on a plain key: LCTL(KC_A), RALT(KC_E), MEH, HYPR ...
  if (q >= QK.MODS && q <= QK.MODS_MAX) {
    if (q === MEH_Q) return MEH_K;
    if (q === HYPR_Q) return HYPR_K;
    const mods = (q >> 8) & 0x1f;
    const key = q & 0xff;
    const right = (mods & QMK_MOD.RIGHT) !== 0;
    // Kaleidoscope only has a right-hand flag for Alt (AltGr)
    if (isHidBasic(key) && (!right || (mods & 0x0f) === QMK_MOD.ALT)) {
      let k = key;
      if (mods & QMK_MOD.CTRL) k |= KC.FLAG_CTRL;
      if (mods & QMK_MOD.SHIFT) k |= KC.FLAG_SHIFT;
      if (mods & QMK_MOD.GUI) k |= KC.FLAG_GUI;
      if (mods & QMK_MOD.ALT) k |= right ? KC.FLAG_RALT : KC.FLAG_LALT;
      return k;
    }
    return fromPool(q);
  }

  // Mod-tap: MT(MOD_LCTL, KC_A) -> dual function "Control / A"
  if (q >= QK.MOD_TAP && q <= QK.MOD_TAP_MAX) {
    const index = qmkModToHidIndex((q >> 8) & 0x1f);
    const key = q & 0xff;
    if (index >= 0 && isHidBasic(key)) return KC.DUAL_MOD + (index << 8) + key;
    return fromPool(q);
  }

  // Layer-tap: LT(1, KC_SPC) -> dual function "Layer #2 / Space"
  if (q >= QK.LAYER_TAP && q <= QK.LAYER_TAP_MAX) {
    const layer = (q >> 8) & 0x0f;
    const key = q & 0xff;
    if (layer < 8 && isHidBasic(key)) return KC.DUAL_LAYER + (layer << 8) + key;
    return fromPool(q);
  }

  const layer = q & 0x1f;
  if (q >= QK.MOMENTARY && q < QK.MOMENTARY + 0x20 && layer < KC.LAYER_COUNT) return KC.SHIFT_TO_LAYER + layer;
  if (q >= QK.TOGGLE_LAYER && q < QK.TOGGLE_LAYER + 0x20 && layer < KC.LAYER_COUNT) return KC.LOCK_LAYER + layer;
  if (q >= QK.TO && q < QK.TO + 0x20 && layer < KC.LAYER_COUNT) return KC.MOVE_TO_LAYER + layer;
  if (q >= QK.ONE_SHOT_LAYER && q < QK.ONE_SHOT_LAYER + 0x20 && layer < 8) return KC.ONESHOT_LAYER + layer;
  if (q >= QK.ONE_SHOT_MOD && q < QK.ONE_SHOT_MOD + 0x20) {
    const index = qmkModToHidIndex(q & 0x1f);
    if (index >= 0) return KC.ONESHOT_MOD + index;
  }
  if (q === QK.CAPS_WORD_TOGGLE) return KC.CAPS_WORD;

  return toReservedRange(q);
};

/** Kaleidoscope keycode -> QMK keycode. Undefined when QMK has no equivalent
 * (Superkeys, Bazecor macros, LED effects, mouse warp ...). */
export const kaleidoscopeToQmk = (k: number): number | undefined => {
  if (k === KC.NO_KEY) return QK.NO;
  if (k === KC.TRANSPARENT) return QK.TRANSPARENT;

  // Reserved range: a QMK-only key read from the keyboard
  if (k >= QMK_RANGE_FIRST && k <= QMK_RANGE_LAST) {
    if (k >= POOL_FIRST) return pool.get(k);
    const seg = SEGMENTS.find(s => k >= s.kFirst && k <= s.kFirst + (s.qmkLast - s.qmkFirst));
    return seg ? seg.qmkFirst + (k - seg.kFirst) : undefined;
  }

  if (k < 256) return isHidBasic(k) ? k : undefined;

  const special = basicK2Q.get(k);
  if (special !== undefined) return special;
  if (k === MEH_K) return MEH_Q;
  if (k === HYPR_K) return HYPR_Q;

  // Plain key with modifier flags
  if (k < 8192) {
    const key = k & 0xff;
    if (!isHidBasic(key)) return undefined;
    let mods = 0;
    if (k & KC.FLAG_CTRL) mods |= QMK_MOD.CTRL;
    if (k & KC.FLAG_SHIFT) mods |= QMK_MOD.SHIFT;
    if (k & KC.FLAG_GUI) mods |= QMK_MOD.GUI;
    if (k & KC.FLAG_LALT) mods |= QMK_MOD.ALT;
    // QMK can't mix left and right modifiers: AltGr turns the whole set right-handed
    if (k & KC.FLAG_RALT) mods |= QMK_MOD.ALT | ((k & KC.FLAG_LALT) === 0 ? QMK_MOD.RIGHT : 0);
    // QK_MODS (0x0100) is not an offset: it is the Ctrl bit itself
    return (mods << 8) | key;
  }

  if (k >= KC.SHIFT_TO_LAYER && k < KC.SHIFT_TO_LAYER + KC.LAYER_COUNT) return QK.MOMENTARY + (k - KC.SHIFT_TO_LAYER);
  if (k >= KC.LOCK_LAYER && k < KC.LOCK_LAYER + KC.LAYER_COUNT) return QK.TOGGLE_LAYER + (k - KC.LOCK_LAYER);
  if (k >= KC.MOVE_TO_LAYER && k < KC.MOVE_TO_LAYER + KC.LAYER_COUNT) return QK.TO + (k - KC.MOVE_TO_LAYER);
  if (k >= KC.ONESHOT_MOD && k < KC.ONESHOT_MOD + 8) return QK.ONE_SHOT_MOD + hidIndexToQmkMod(k - KC.ONESHOT_MOD);
  if (k >= KC.ONESHOT_LAYER && k < KC.ONESHOT_LAYER + 8) return QK.ONE_SHOT_LAYER + (k - KC.ONESHOT_LAYER);

  if (k >= KC.DUAL_MOD && k < KC.DUAL_LAYER) {
    const offset = k - KC.DUAL_MOD;
    const index = offset >> 8;
    const key = offset & 0xff;
    if (index < 8 && isHidBasic(key)) return QK.MOD_TAP | (hidIndexToQmkMod(index) << 8) | key;
    return undefined;
  }
  if (k >= KC.DUAL_LAYER && k < KC.DUAL_LAYER + (8 << 8)) {
    const offset = k - KC.DUAL_LAYER;
    const key = offset & 0xff;
    if (isHidBasic(key)) return QK.LAYER_TAP | ((offset >> 8) << 8) | key;
    return undefined;
  }
  if (k === KC.CAPS_WORD) return QK.CAPS_WORD_TOGGLE;
  return undefined;
};

/* ---------- labels for the QMK-only keys ---------- */

const QUANTUM_NAMES: { [code: number]: [string, string] } = {
  // code: [short label, verbose]
  0x7c00: ["BOOT", "Bootloader (QK_BOOT)"],
  0x7c01: ["REBOOT", "Reboot (QK_REBOOT)"],
  0x7c02: ["DEBUG", "Debug toggle"],
  0x7c03: ["CLR EEP", "Clear EEPROM"],
  0x7c16: ["GESC", "Grave escape"],
  0x7c18: ["LCPO", "Left Ctrl / ("],
  0x7c19: ["RCPC", "Right Ctrl / )"],
  0x7c1a: ["LSPO", "Left Shift / ("],
  0x7c1b: ["RSPC", "Right Shift / )"],
  0x7c1c: ["LAPO", "Left Alt / ("],
  0x7c1d: ["RAPC", "Right Alt / )"],
  0x7c1e: ["SFTENT", "Right Shift / Enter"],
  0x7c50: ["CMB ON", "Combos on"],
  0x7c51: ["CMB OFF", "Combos off"],
  0x7c52: ["CMB TGL", "Combos toggle"],
  0x7c58: ["LEADER", "Leader key"],
  0x7c59: ["LOCK", "Key lock"],
  0x7c5a: ["OS ON", "One-shot on"],
  0x7c5b: ["OS OFF", "One-shot off"],
  0x7c5c: ["OS TGL", "One-shot toggle"],
  0x7c74: ["AC ON", "Autocorrect on"],
  0x7c75: ["AC OFF", "Autocorrect off"],
  0x7c76: ["AC TGL", "Autocorrect toggle"],
  0x7c77: ["TL LOW", "Tri-layer lower"],
  0x7c78: ["TL UPP", "Tri-layer upper"],
  0x7c79: ["REPEAT", "Repeat key"],
  0x7c7a: ["ALT REP", "Alternate repeat key"],
  0x7c7b: ["LYR LCK", "Layer lock"],
};

const LIGHTING_NAMES: { [code: number]: string } = {
  0x7820: "RGB TOG",
  0x7821: "RGB MOD",
  0x7822: "RGB RMOD",
  0x7823: "HUE +",
  0x7824: "HUE -",
  0x7825: "SAT +",
  0x7826: "SAT -",
  0x7827: "VAL +",
  0x7828: "VAL -",
  0x7829: "SPD +",
  0x782a: "SPD -",
};

const modNames = (mods: number) => {
  const side = mods & QMK_MOD.RIGHT ? "R" : "";
  const names: string[] = [];
  if (mods & QMK_MOD.CTRL) names.push(`${side}C`);
  if (mods & QMK_MOD.SHIFT) names.push(`${side}S`);
  if (mods & QMK_MOD.ALT) names.push(`${side}A`);
  if (mods & QMK_MOD.GUI) names.push(`${side}G`);
  return names.join("+");
};

const hex = (q: number) => `0x${q.toString(16).toUpperCase().padStart(4, "0")}`;

/** Label for a QMK keycode that Bazecor has no key of its own for. */
export const qmkLabel = (q: number): { top?: string; primary: string; verbose: string } => {
  const layer = q & 0x1f;
  if (QUANTUM_NAMES[q]) return { primary: QUANTUM_NAMES[q][0], verbose: QUANTUM_NAMES[q][1] };
  if (LIGHTING_NAMES[q]) return { top: "RGB", primary: LIGHTING_NAMES[q], verbose: `Lighting ${LIGHTING_NAMES[q]}` };
  if (q >= QK.TAP_DANCE && q <= QK.TAP_DANCE + 0xff) {
    return { top: "TAPDANCE", primary: `TD ${q - QK.TAP_DANCE}`, verbose: `Vial tap dance ${q - QK.TAP_DANCE}` };
  }
  if (q >= QK.MACRO && q < QK.MACRO + 0x80) {
    return { top: "MACRO", primary: `M${q - QK.MACRO}`, verbose: `Vial macro ${q - QK.MACRO}` };
  }
  if (q >= QK.LAYER_TAP_TOGGLE && q < QK.LAYER_TAP_TOGGLE + 0x20) {
    return { top: "TT", primary: `L${layer + 1}`, verbose: `Tap-toggle layer ${layer + 1} (TT)` };
  }
  if (q >= QK.DEF_LAYER && q < QK.DEF_LAYER + 0x20) {
    return { top: "DEFAULT", primary: `L${layer + 1}`, verbose: `Default layer ${layer + 1} (DF)` };
  }
  if (q >= QK.PERSISTENT_DEF_LAYER && q < QK.PERSISTENT_DEF_LAYER + 0x20) {
    return { top: "DEFAULT", primary: `L${layer + 1}`, verbose: `Persistent default layer ${layer + 1} (PDF)` };
  }
  if (q >= QK.LAYER_MOD && q < QK.TO) {
    const l = (q >> 5) & 0x0f;
    return { top: "LM", primary: `L${l + 1} ${modNames(q & 0x1f)}`, verbose: `Layer ${l + 1} with ${modNames(q & 0x1f)}` };
  }
  if (q >= QK.ONE_SHOT_MOD && q < QK.ONE_SHOT_MOD + 0x20) {
    return { top: "OSM", primary: modNames(q & 0x1f), verbose: `One-shot ${modNames(q & 0x1f)}` };
  }
  if (q >= QK.MOD_TAP && q <= QK.MOD_TAP_MAX) {
    const key = qmkToKaleidoscope(q & 0xff);
    return { top: `${modNames((q >> 8) & 0x1f)} /`, primary: `#${key}`, verbose: `Mod-tap ${hex(q)}` };
  }
  if (q >= QK.LAYER_TAP && q <= QK.LAYER_TAP_MAX) {
    return { top: `L${((q >> 8) & 0x0f) + 1} /`, primary: `${hex(q & 0xff)}`, verbose: `Layer-tap ${hex(q)}` };
  }
  if (q >= QK.KB && q < QK.USER) return { top: "KB", primary: `${q - QK.KB}`, verbose: `Keyboard keycode ${q - QK.KB}` };
  if (q >= QK.USER && q < QK.USER + 0x20)
    return { top: "USER", primary: `${q - QK.USER}`, verbose: `User keycode ${q - QK.USER}` };
  return { top: "QMK", primary: hex(q), verbose: `QMK keycode ${hex(q)}` };
};

/** Label for a code in the reserved range, or undefined if it isn't one. */
export const reservedLabel = (k: number) => {
  if (k < QMK_RANGE_FIRST || k > QMK_RANGE_LAST) return undefined;
  const q = kaleidoscopeToQmk(k);
  if (q === undefined) return { top: "QMK", primary: "?", verbose: "Unknown QMK keycode" };
  return qmkLabel(q);
};

/** QMK-only keys offered in Bazecor's key picker for VIA keyboards. */
export const QMK_PICKER_KEYS: Array<{ q: number; label: string }> = [
  { q: QK.BOOT, label: "Bootloader" },
  { q: QK.REBOOT, label: "Reboot" },
  { q: QK.CLEAR_EEPROM, label: "Clear EEPROM" },
  { q: QK.LAYER_LOCK, label: "Layer lock" },
  { q: QK.REPEAT_KEY, label: "Repeat key" },
  { q: QK.CAPS_WORD_TOGGLE, label: "Caps Word" },
  { q: 0x7c16, label: "Grave escape" },
];

/** Forget the session pool (used when a keyboard disconnects, and by tests). */
export const resetQmkPool = () => {
  pool.clear();
  poolReverse.clear();
};
