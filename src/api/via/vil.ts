/* eslint-disable no-bitwise */
/* Keymap backups in Vial's .vil format (vial-gui save_layout / restore_layout),
 * so a file saved here opens in Vial and the other way round.
 *
 * {
 *   "version": 1, "uid": <uint64>,
 *   "layout": [layer][row][col] keycode names, -1 where the matrix has no key,
 *   "encoder_layout": [], "layout_options": -1,
 *   "macro": [[["text","abc"],["tap","KC_A"],["delay",100]], ...],
 *   "vial_protocol": 6, "via_protocol": 9,
 *   "tap_dance": [[tap, hold, double tap, tap+hold, tapping term], ...],
 *   "combo": [[key1, key2, key3, key4, output], ...],
 *   "key_override": [{trigger, replacement, layers, trigger_mods, negative_mod_mask, suppressed_mods, options}],
 *   "alt_repeat_key": [],
 *   "settings": {"7": 200, ...}
 * }
 * Vial ignores keys it doesn't know, so layer names ride along under
 * "silakka54_configurator". */
import { keycodeName, parseKeycode } from "./qmkNames";
import { Macro, macroFromVil, macroToVil } from "./macros";
import type { Combo, TapDance } from "./ViaKeyboard";

export type Backup = {
  layout: number[][][]; // QMK codes [layer][row][col], -1 where there is no key
  macros: Macro[];
  tapDance: TapDance[];
  combos: Combo[];
  keyOverrides: number[][]; // raw 10-byte entries
  settings: { [qsid: number]: number };
  layerNames?: string[];
  uid?: bigint;
  viaProtocol?: number;
  vialProtocol?: number;
};

const UID_MARK = "__vial_uid__";

/* vial_key_override_entry_t <-> the .vil object */
const koToVil = (raw: number[]) => ({
  trigger: keycodeName(raw[0] | (raw[1] << 8)),
  replacement: keycodeName(raw[2] | (raw[3] << 8)),
  layers: raw[4] | (raw[5] << 8),
  trigger_mods: raw[6],
  negative_mod_mask: raw[7],
  suppressed_mods: raw[8],
  options: raw[9],
});

const koFromVil = (o: { [k: string]: unknown }): number[] => {
  const trigger = parseKeycode(o.trigger as string);
  const replacement = parseKeycode(o.replacement as string);
  const layers = Number(o.layers) & 0xffff;
  return [
    trigger & 0xff,
    trigger >> 8,
    replacement & 0xff,
    replacement >> 8,
    layers & 0xff,
    layers >> 8,
    Number(o.trigger_mods) & 0xff,
    Number(o.negative_mod_mask) & 0xff,
    Number(o.suppressed_mods) & 0xff,
    Number(o.options) & 0xff,
  ];
};

/** A backup as .vil text. */
export const toVil = (b: Backup): string => {
  const data = {
    version: 1,
    uid: b.uid !== undefined ? UID_MARK : 0,
    layout: b.layout.map(layer => layer.map(row => row.map(code => (code < 0 ? -1 : keycodeName(code))))),
    encoder_layout: [] as unknown[],
    layout_options: -1,
    macro: b.macros.map(macroToVil),
    vial_protocol: b.vialProtocol ?? 6,
    via_protocol: b.viaProtocol ?? 9,
    tap_dance: b.tapDance.map(td => [
      keycodeName(td.onTap),
      keycodeName(td.onHold),
      keycodeName(td.onDoubleTap),
      keycodeName(td.onTapHold),
      td.tappingTerm,
    ]),
    combo: b.combos.map(c => [...c.keys.map(keycodeName), keycodeName(c.output)]),
    key_override: b.keyOverrides.map(koToVil),
    alt_repeat_key: [] as unknown[],
    settings: Object.fromEntries(Object.entries(b.settings).map(([k, v]) => [String(k), v])),
    silakka54_configurator: { layer_names: b.layerNames ?? [] },
  };
  // The uid is a uint64: too big for a JS number, so it is written as digits by hand
  return JSON.stringify(data, null, 2).replace(`"${UID_MARK}"`, b.uid !== undefined ? b.uid.toString() : "0");
};

class VilError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VilError";
  }
}

const readCode = (v: unknown, where: string): number => {
  try {
    return parseKeycode(v as string | number);
  } catch (e) {
    throw new VilError(`${where}: ${(e as Error).message}`);
  }
};

/** Reads a .vil (or a backup saved here). Throws a VilError saying what is wrong. */
export const fromVil = (text: string): Backup => {
  let data: { [k: string]: unknown };
  try {
    // keep the uint64 uid exact: quote it before JSON.parse turns it into a float
    data = JSON.parse(text.replace(/"uid"\s*:\s*(\d+)/, '"uid": "$1"'));
  } catch {
    throw new VilError("This is not a .vil file (it is not valid JSON).");
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.layout)) {
    throw new VilError('This is not a .vil file (it has no "layout").');
  }
  const layout = (data.layout as unknown[][][]).map((layer, l) =>
    (Array.isArray(layer) ? layer : []).map((row, r) =>
      (Array.isArray(row) ? row : []).map((v, c) =>
        v === -1 || v === null ? -1 : readCode(v, `Layer ${l + 1}, row ${r}, column ${c}`),
      ),
    ),
  );
  const macros = Array.isArray(data.macro)
    ? (data.macro as unknown[]).map((m, i) => {
        try {
          return macroFromVil(m);
        } catch (e) {
          throw new VilError(`Macro M${i}: ${(e as Error).message}`);
        }
      })
    : [];
  const tapDance = Array.isArray(data.tap_dance)
    ? (data.tap_dance as unknown[][]).map((t, i) => ({
        onTap: readCode(t[0], `Tap dance ${i}`),
        onHold: readCode(t[1], `Tap dance ${i}`),
        onDoubleTap: readCode(t[2], `Tap dance ${i}`),
        onTapHold: readCode(t[3], `Tap dance ${i}`),
        tappingTerm: Number(t[4]) || 0,
      }))
    : [];
  const combos = Array.isArray(data.combo)
    ? (data.combo as unknown[][]).map((c, i) => ({
        keys: [0, 1, 2, 3].map(k => readCode(c[k] ?? 0, `Combo ${i}`)) as Combo["keys"],
        output: readCode(c[4] ?? 0, `Combo ${i}`),
      }))
    : [];
  const keyOverrides = Array.isArray(data.key_override)
    ? (data.key_override as Array<{ [k: string]: unknown }>).map((o, i) => {
        try {
          return koFromVil(o);
        } catch (e) {
          throw new VilError(`Key override ${i}: ${(e as Error).message}`);
        }
      })
    : [];
  const settings: Backup["settings"] = {};
  if (data.settings && typeof data.settings === "object") {
    Object.entries(data.settings as { [k: string]: unknown }).forEach(([k, v]) => {
      const qsid = Number(k);
      if (Number.isInteger(qsid) && typeof v === "number") settings[qsid] = v;
    });
  }
  const extra = data.silakka54_configurator as { layer_names?: unknown } | undefined;
  const layerNames = Array.isArray(extra?.layer_names) ? (extra.layer_names as unknown[]).map(String) : undefined;
  const uid = typeof data.uid === "string" && /^\d+$/.test(data.uid) ? BigInt(data.uid) : undefined;
  return {
    layout,
    macros,
    tapDance,
    combos,
    keyOverrides,
    settings,
    layerNames,
    uid,
    viaProtocol: typeof data.via_protocol === "number" ? data.via_protocol : undefined,
    vialProtocol: typeof data.vial_protocol === "number" ? data.vial_protocol : undefined,
  };
};
