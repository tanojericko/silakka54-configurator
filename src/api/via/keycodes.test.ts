/* eslint-disable no-bitwise */
import { describe, it, expect, beforeEach } from "vitest";
import { kaleidoscopeToQmk, qmkToKaleidoscope, qmkLabel, reservedLabel, resetQmkPool, QMK_RANGE_FIRST } from "./keycodes";

describe("QMK <-> Kaleidoscope keycodes", () => {
  beforeEach(() => resetQmkPool());

  it.each([
    ["KC_NO", 0x0000, 0],
    ["KC_TRNS", 0x0001, 65535],
    ["KC_A", 0x0004, 4],
    ["KC_ESC", 0x0029, 41],
    ["KC_LSFT", 0x00e1, 225],
    ["KC_RALT", 0x00e6, 230],
    ["KC_AUDIO_MUTE", 0x00a8, 19682],
    ["KC_VOLU", 0x00a9, 23785],
    ["KC_MPLY", 0x00ae, 22733],
    ["KC_MS_BTN1", 0x00d1, 20545],
    ["KC_WH_D", 0x00da, 20498],
    ["LCTL(KC_C)", 0x0106, 0x0100 | 6],
    ["LSFT(KC_1)", 0x021e, 0x0800 | 0x1e],
    ["RALT(KC_E)", 0x1408, 0x0400 | 8],
    ["LCA(KC_DEL)", 0x054c, 0x0100 | 0x0200 | 0x4c],
    ["MEH", 0x0700, 2530],
    ["HYPR", 0x0f00, 3043],
    ["MO(1)", 0x5221, 17451],
    ["TG(2)", 0x5262, 17410],
    ["TO(0)", 0x5200, 17492],
    ["OSL(3)", 0x5283, 49164],
    ["OSM(MOD_LSFT)", 0x52a2, 49154],
    ["OSM(MOD_RALT)", 0x52b4, 49159],
    ["MT(MOD_LCTL, KC_A)", 0x2104, 49169 + 4],
    ["MT(MOD_LSFT, KC_Z)", 0x221d, 49425 + 0x1d],
    ["MT(MOD_RALT, KC_X)", 0x341b, 50705 + 0x1b],
    ["LT(1, KC_SPC)", 0x412c, 51474 + 0x2c],
    ["QK_CAPS_WORD_TOGGLE", 0x7c73, 54371],
  ])("%s maps both ways", (_name, q, k) => {
    expect(qmkToKaleidoscope(q)).toBe(k);
    expect(kaleidoscopeToQmk(k)).toBe(q);
  });

  it("LT() layer index matches Bazecor's 'Layer #n' (1-based) dual-function tables", () => {
    // Bazecor's "Layer #1 /" table starts at 51218, i.e. layer index 0
    expect(qmkToKaleidoscope(0x4004)).toBe(51218 + 4);
    expect(qmkToKaleidoscope(0x4104)).toBe(51474 + 4);
  });

  it.each([
    ["QK_BOOT", 0x7c00],
    ["TD(0)", 0x5700],
    ["Vial M3", 0x7703],
    ["TT(1)", 0x52c1],
    ["DF(2)", 0x5242],
    ["RGB_TOG", 0x7820],
    ["QK_LAYER_LOCK", 0x7c7b],
    ["KC_MAIL", 0x00b1],
    ["MO(12)", 0x522c],
    ["OSM(MOD_LCTL|MOD_LSFT)", 0x52a3],
  ])("%s goes to the stable reserved range and back", (_name, q) => {
    const k = qmkToKaleidoscope(q);
    expect(k).toBeGreaterThanOrEqual(QMK_RANGE_FIRST);
    expect(k).toBeLessThan(0xf600);
    expect(kaleidoscopeToQmk(k)).toBe(q);
    expect(reservedLabel(k)).toBeDefined();
  });

  it.each([
    ["MEH_T(KC_A)", 0x2704],
    ["LT(9, KC_A)", 0x4904],
    ["RCTL(KC_A)", 0x1104],
  ])("%s goes to the session pool and back", (_name, q) => {
    const k = qmkToKaleidoscope(q);
    expect(k).toBeGreaterThanOrEqual(0xf600);
    expect(qmkToKaleidoscope(q)).toBe(k); // same code every time
    expect(kaleidoscopeToQmk(k)).toBe(q);
  });

  it("rejects Bazecor-only keys", () => {
    expect(kaleidoscopeToQmk(53980)).toBeUndefined(); // Superkey 1
    expect(kaleidoscopeToQmk(53852)).toBeUndefined(); // Bazecor macro 1
    expect(kaleidoscopeToQmk(20576)).toBeUndefined(); // mouse warp end
  });

  it("AltGr with other modifiers becomes a right-hand QMK modifier set", () => {
    // Control + AltGr + A
    expect(kaleidoscopeToQmk(0x0100 | 0x0400 | 4)).toBe(0x0100 | ((0x01 | 0x04 | 0x10) << 8) | 4);
  });

  it("labels QMK-only keys", () => {
    expect(qmkLabel(0x7c00).primary).toBe("BOOT");
    expect(qmkLabel(0x5703).primary).toBe("TD 3");
    expect(qmkLabel(0x52c1)).toMatchObject({ top: "TT", primary: "L2" });
  });
});
