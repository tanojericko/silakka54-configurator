/* eslint-disable no-bitwise */
import { describe, expect, it } from "vitest";
import {
  ALL_LAYERS,
  KO,
  KO_NEW_OPTIONS,
  decodeKeyOverride,
  encodeKeyOverride,
  isEmptyKeyOverride,
  keyOverrideProblem,
  startKeyOverride,
  withTriggerMods,
} from "./keyOverrides";

const KC_BSPC = 0x2a;
const KC_DEL = 0x4c;
const LSFT = 0x02;
const RSFT = 0x20;
const empty = decodeKeyOverride(Array(10).fill(0));

describe("key override entries", () => {
  it("encodes Shift + Backspace = Delete as vial_key_override_entry_t", () => {
    const ko = { ...startKeyOverride(empty), trigger: KC_BSPC, replacement: KC_DEL, triggerMods: LSFT, suppressedMods: LSFT };
    expect(encodeKeyOverride(ko)).toEqual([0x2a, 0x00, 0x4c, 0x00, 0xff, 0xff, 0x02, 0x00, 0x02, 0x87]);
    expect(decodeKeyOverride(encodeKeyOverride(ko))).toEqual(ko);
  });

  it("keeps 16-bit keycodes and the top layer bit", () => {
    const raw = [0x34, 0x12, 0x02, 0x52, 0x01, 0x80, 0xff, 0x10, 0x20, 0x3f];
    const ko = decodeKeyOverride(raw);
    expect(ko).toMatchObject({ trigger: 0x1234, replacement: 0x5202, layers: 0x8001, triggerMods: 0xff });
    expect(encodeKeyOverride(ko)).toEqual(raw);
  });

  it("an unused slot becomes a working override on its first edit, and only then", () => {
    expect(isEmptyKeyOverride(empty)).toBe(true);
    const started = startKeyOverride(empty);
    expect(started.layers).toBe(ALL_LAYERS);
    expect(started.options).toBe(KO_NEW_OPTIONS);
    expect(started.options & KO.ENABLED).toBe(KO.ENABLED);
    const custom = { ...started, layers: 0x0002, options: KO.ENABLED | KO.TRIGGER_DOWN };
    expect(startKeyOverride(custom)).toBe(custom);
  });

  it("suppressed modifiers follow the trigger modifiers until set on their own", () => {
    const a = withTriggerMods(startKeyOverride(empty), LSFT);
    expect(a.suppressedMods).toBe(LSFT);
    const b = withTriggerMods(a, LSFT | RSFT);
    expect(b.suppressedMods).toBe(LSFT | RSFT);
    const own = withTriggerMods({ ...b, suppressedMods: 0 }, LSFT);
    expect(own.suppressedMods).toBe(0);
  });

  it("says why an override would do nothing", () => {
    const base = { ...startKeyOverride(empty), trigger: KC_BSPC, replacement: KC_DEL, triggerMods: LSFT };
    expect(keyOverrideProblem(base, 8)).toBeNull();
    expect(keyOverrideProblem(empty, 8)).toBeNull();
    expect(keyOverrideProblem({ ...base, options: base.options & ~KO.ENABLED, trigger: 0 }, 8)).toBeNull();
    expect(keyOverrideProblem({ ...base, trigger: 0 }, 8)).toMatch(/trigger/);
    expect(keyOverrideProblem({ ...base, triggerMods: 0 }, 8)).toMatch(/modifier/);
    // layers above the keyboard's 8 don't count
    expect(keyOverrideProblem({ ...base, layers: 0xff00 }, 8)).toMatch(/layer/);
    expect(keyOverrideProblem({ ...base, options: KO.ENABLED | KO.NEGATIVE_MOD_UP }, 8)).toMatch(/activate/);
  });
});
