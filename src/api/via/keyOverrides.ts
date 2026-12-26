/* eslint-disable no-bitwise */
/* Silakka54 Configurator -- Vial key overrides
 * Copyright (C) 2026  Silakka54 Configurator contributors
 *
 * This program is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free Software
 * Foundation, version 3.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

/* A key override sends another key while modifiers are held: Shift + Backspace = Delete.
 *
 * vial_key_override_entry_t (quantum/vial.h), 10 bytes, little-endian:
 *   uint16 trigger, uint16 replacement, uint16 layers (bit n = layer n),
 *   uint8 trigger_mods, uint8 negative_mod_mask, uint8 suppressed_mods, uint8 options
 * Modifier masks: bit 0 LCtrl, 1 LShift, 2 LAlt, 3 LGui, 4 RCtrl, 5 RShift, 6 RAlt, 7 RGui. */

export type KeyOverride = {
  trigger: number;
  replacement: number;
  layers: number;
  triggerMods: number;
  negativeMods: number;
  suppressedMods: number;
  options: number;
};

/* options bits (vial.h) */
export const KO = {
  TRIGGER_DOWN: 1 << 0,
  REQUIRED_MOD_DOWN: 1 << 1,
  NEGATIVE_MOD_UP: 1 << 2,
  ONE_MOD: 1 << 3,
  NO_REREGISTER_TRIGGER: 1 << 4,
  NO_UNREGISTER_ON_OTHER_KEY_DOWN: 1 << 5,
  ENABLED: 1 << 7,
} as const;

/* QMK's ko_options_default (all three ways to activate), switched on */
export const KO_NEW_OPTIONS = KO.ENABLED | KO.TRIGGER_DOWN | KO.REQUIRED_MOD_DOWN | KO.NEGATIVE_MOD_UP;
export const ALL_LAYERS = 0xffff;

export const MODS: { bit: number; label: string; name: string }[] = [
  { bit: 0x01, label: "LCtrl", name: "Left Ctrl" },
  { bit: 0x02, label: "LShift", name: "Left Shift" },
  { bit: 0x04, label: "LAlt", name: "Left Alt" },
  { bit: 0x08, label: "LGui", name: "Left Gui" },
  { bit: 0x10, label: "RCtrl", name: "Right Ctrl" },
  { bit: 0x20, label: "RShift", name: "Right Shift" },
  { bit: 0x40, label: "RAlt", name: "Right Alt" },
  { bit: 0x80, label: "RGui", name: "Right Gui" },
];

/* Worded from QMK's key override docs. (Vial's own labels for the last two are swapped.) */
export const KO_OPTIONS: { bit: number; label: string }[] = [
  { bit: KO.TRIGGER_DOWN, label: "Activate when the trigger key is pressed while the modifiers are held" },
  { bit: KO.REQUIRED_MOD_DOWN, label: "Activate when a modifier is pressed while the trigger key is held" },
  { bit: KO.NEGATIVE_MOD_UP, label: "Activate when a negative modifier is released" },
  { bit: KO.ONE_MOD, label: "Any one of the modifiers is enough, not all of them" },
  { bit: KO.NO_UNREGISTER_ON_OTHER_KEY_DOWN, label: "Stay active when another key is pressed" },
  { bit: KO.NO_REREGISTER_TRIGGER, label: "Don't press the trigger key again when the override ends" },
];

const u16 = (r: ArrayLike<number>, i: number) => r[i] | (r[i + 1] << 8);
const le16 = (v: number) => [v & 0xff, (v >> 8) & 0xff];

export const decodeKeyOverride = (raw: ArrayLike<number>): KeyOverride => ({
  trigger: u16(raw, 0),
  replacement: u16(raw, 2),
  layers: u16(raw, 4),
  triggerMods: raw[6],
  negativeMods: raw[7],
  suppressedMods: raw[8],
  options: raw[9],
});

export const encodeKeyOverride = (ko: KeyOverride): number[] => [
  ...le16(ko.trigger),
  ...le16(ko.replacement),
  ...le16(ko.layers),
  ko.triggerMods & 0xff,
  ko.negativeMods & 0xff,
  ko.suppressedMods & 0xff,
  ko.options & 0xff,
];

export const isEmptyKeyOverride = (ko: KeyOverride) => encodeKeyOverride(ko).every(b => b === 0);

/* An unused slot is all zeros, which means "off, on no layers". The first edit turns it into a
 * working override: on, on every layer, activating the usual ways. */
export const startKeyOverride = (ko: KeyOverride): KeyOverride =>
  isEmptyKeyOverride(ko) ? { ...ko, layers: ALL_LAYERS, options: KO_NEW_OPTIONS } : ko;

/* The modifiers are normally hidden from the replacement (Shift + Backspace sends a plain Delete),
 * so suppressed mods follow the trigger mods until someone sets them on their own. */
export const withTriggerMods = (ko: KeyOverride, mods: number): KeyOverride => ({
  ...ko,
  triggerMods: mods,
  suppressedMods: ko.suppressedMods === ko.triggerMods ? mods : ko.suppressedMods,
});

/* Problems that make an override do nothing, worded for the person editing it */
export const keyOverrideProblem = (ko: KeyOverride, layerCount: number): string | null => {
  if (isEmptyKeyOverride(ko) || !(ko.options & KO.ENABLED)) return null;
  if (ko.trigger === 0) return "Pick a trigger key";
  if (ko.triggerMods === 0) return "Pick at least one modifier";
  if ((ko.layers & ((1 << layerCount) - 1)) === 0) return "Turn on at least one layer";
  if (!(ko.options & (KO.TRIGGER_DOWN | KO.REQUIRED_MOD_DOWN))) return "Pick a way for it to activate";
  return null;
};
