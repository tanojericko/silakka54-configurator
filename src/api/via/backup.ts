/* Reads everything a backup holds from the keyboard, and writes a backup back,
 * touching only what differs. */
import ViaKeyboard from "./ViaKeyboard";
import { Backup } from "./vil";
import { Macro, encodeMacro } from "./macros";

const sameMacros = (a: Macro[], b: Macro[]) =>
  a.length === b.length && a.every((m, i) => encodeMacro(m).join(",") === encodeMacro(b[i]).join(","));

/** Everything on the keyboard, as a backup. */
export const readBackup = async (via: ViaKeyboard, layerNames?: string[]): Promise<Backup> => {
  const qmk = await via.getQmkKeymap();
  const present = new Set(via.layout.gridToMatrix.filter(Boolean).map(p => `${p[0]},${p[1]}`));
  const layout = qmk.map(layer => layer.map((row, r) => row.map((code, c) => (present.has(`${r},${c}`) ? code : -1))));
  const { macros } = await via.readMacros();
  const counts = await via.entryCounts();
  const tapDance = [];
  for (let i = 0; i < counts.tapDance; i += 1) tapDance.push(await via.getTapDance(i)); // eslint-disable-line no-await-in-loop
  const combos = [];
  for (let i = 0; i < counts.combo; i += 1) combos.push(await via.getCombo(i)); // eslint-disable-line no-await-in-loop
  const keyOverrides = [];
  for (let i = 0; i < counts.keyOverride; i += 1) keyOverrides.push(await via.getKeyOverrideRaw(i)); // eslint-disable-line no-await-in-loop
  const settings: Backup["settings"] = {};
  for (const qsid of await via.supportedSettings()) settings[qsid] = await via.getSetting(qsid); // eslint-disable-line no-await-in-loop
  return {
    layout,
    macros,
    tapDance,
    combos,
    keyOverrides,
    settings,
    layerNames,
    uid: via.vialUid,
    viaProtocol: via.protocolVersion,
    vialProtocol: via.vialProtocol,
  };
};

/** The backup's macros, sized to the keyboard's macro count. */
const fitMacros = (macros: Macro[], count: number): Macro[] => Array.from({ length: count }, (_, i) => macros[i] ?? []);

/** Whether restoring this backup would change the macros (which needs the keyboard unlocked). */
export const backupChangesMacros = async (via: ViaKeyboard, backup: Backup): Promise<boolean> => {
  const { macros } = await via.readMacros();
  return !sameMacros(macros, fitMacros(backup.macros, macros.length));
};

export type RestoreSummary = {
  keys: number;
  macros: boolean;
  tapDance: number;
  combos: number;
  keyOverrides: number;
  settings: number;
};

/** Writes a backup to the keyboard. Macros are skipped when `withMacros` is false. */
export const restoreBackup = async (via: ViaKeyboard, backup: Backup, withMacros: boolean): Promise<RestoreSummary> => {
  const summary: RestoreSummary = { keys: 0, macros: false, tapDance: 0, combos: 0, keyOverrides: 0, settings: 0 };
  summary.keys = await via.setQmkKeymap(backup.layout);

  if (withMacros) {
    const { macros } = await via.readMacros();
    const next = fitMacros(backup.macros, macros.length);
    if (!sameMacros(macros, next)) {
      await via.writeMacros(next);
      summary.macros = true;
    }
  }

  const counts = await via.entryCounts();
  for (let i = 0; i < Math.min(counts.tapDance, backup.tapDance.length); i += 1) {
    const cur = await via.getTapDance(i); // eslint-disable-line no-await-in-loop
    if (JSON.stringify(cur) !== JSON.stringify(backup.tapDance[i])) {
      await via.setTapDance(i, backup.tapDance[i]); // eslint-disable-line no-await-in-loop
      summary.tapDance += 1;
    }
  }
  for (let i = 0; i < Math.min(counts.combo, backup.combos.length); i += 1) {
    const cur = await via.getCombo(i); // eslint-disable-line no-await-in-loop
    if (JSON.stringify(cur) !== JSON.stringify(backup.combos[i])) {
      await via.setCombo(i, backup.combos[i]); // eslint-disable-line no-await-in-loop
      summary.combos += 1;
    }
  }
  for (let i = 0; i < Math.min(counts.keyOverride, backup.keyOverrides.length); i += 1) {
    const cur = await via.getKeyOverrideRaw(i); // eslint-disable-line no-await-in-loop
    if (cur.join(",") !== backup.keyOverrides[i].join(",")) {
      await via.setKeyOverrideRaw(i, backup.keyOverrides[i]); // eslint-disable-line no-await-in-loop
      summary.keyOverrides += 1;
    }
  }
  for (const qsid of await via.supportedSettings()) {
    // eslint-disable-next-line no-continue
    if (!(qsid in backup.settings)) continue;
    const cur = await via.getSetting(qsid); // eslint-disable-line no-await-in-loop
    if (cur !== backup.settings[qsid]) {
      await via.setSetting(qsid, backup.settings[qsid]); // eslint-disable-line no-await-in-loop
      summary.settings += 1;
    }
  }
  return summary;
};

/**
 * Only the layers back to the firmware's default keymap. Vial's reset also clears tap dances,
 * combos, key overrides and QMK settings, so those are read first and written back after.
 */
export const resetKeymapOnly = async (via: ViaKeyboard) => {
  const keep = await readBackup(via);
  await via.resetDynamicKeymap();
  await restoreBackup(via, { ...keep, layout: [] }, false);
};

/** The whole keyboard back to how the firmware ships: keymap, macros, tap dances, combos, key overrides, settings. */
export const resetEverything = async (via: ViaKeyboard) => {
  await via.resetDynamicKeymap();
  await via.resetMacros();
};
