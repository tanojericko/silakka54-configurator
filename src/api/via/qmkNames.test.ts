import { describe, it, expect } from "vitest";
import { keycodeName, parseKeycode, keycodeLabel, keycodeOfEvent } from "./qmkNames";

describe("keycodeName: what Vial writes", () => {
  it.each([
    [0x0000, "KC_NO"],
    [0x0001, "KC_TRNS"],
    [0x0004, "KC_A"],
    [0x002a, "KC_BSPACE"],
    [0x00e0, "KC_LCTRL"],
    [0x0106, "LCTL(KC_C)"],
    [0x0235, "LSFT(KC_GRAVE)"], // KC_TILD is written through the wrapper, as Vial does
    [0x2104, "LCTL_T(KC_A)"],
    [0x412c, "LT1(KC_SPACE)"],
    [0x5221, "MO(1)"],
    [0x5262, "TG(2)"],
    [0x52a2, "OSM(MOD_LSFT)"],
    [0x5703, "TD(3)"],
    [0x7701, "M1"],
    [0x7c00, "QK_BOOT"],
    [0x7c73, "QK_CAPS_WORD_TOGGLE"],
    [0x0701, "MEH(KC_TRNS)"],
    [0x7e05, "USER05"],
    [0x3b04, "0x3b04"], // a mod-tap Vial has no name for
  ])("0x%s -> %s", (code, name) => {
    expect(keycodeName(code)).toBe(name);
    expect(parseKeycode(name)).toBe(code);
  });
});

describe("parseKeycode: what Vial reads", () => {
  it.each([
    ["KC_SPC", 0x2c],
    ["KC_BSPC", 0x2a],
    ["KC_TILD", 0x235],
    ["LT(1, KC_SPC)", 0x412c],
    ["LT(1,KC_SPACE)", 0x412c],
    ["MT(MOD_LCTL, KC_A)", 0x2104],
    ["MT(MOD_LCTL|MOD_LSFT, KC_A)", 0x2304],
    ["OSM(MOD_LCTL|MOD_LSFT)", 0x52a3],
    ["LM(2, MOD_LCTL)", 0x5041],
    ["CTL_T(KC_ESC)", 0x2129],
    ["LCTL(LSFT(KC_C))", 0x0306],
    ["0x7C00", 0x7c00],
    [31744, 0x7c00],
    ["_______", 0x01],
    ["CW_TOGG", 0x7c73],
  ])("%s -> 0x%s", (value, code) => {
    expect(parseKeycode(value)).toBe(code);
  });

  it("rejects what it can't read", () => {
    expect(() => parseKeycode("KC_BANANA")).toThrow(/unknown/);
    expect(() => parseKeycode("LT(1")).toThrow();
    expect(() => parseKeycode(70000)).toThrow(/range/);
  });
});

describe("labels and key capture", () => {
  it("labels keys briefly", () => {
    expect(keycodeLabel(0x2a)).toBe("Bksp");
    expect(keycodeLabel(0x2104)).toBe("LCTL A");
    expect(keycodeLabel(0x412c)).toBe("LT1 Space");
    expect(keycodeLabel(0x5221)).toBe("MO(1)");
  });

  it("maps browser key events to HID usages", () => {
    expect(keycodeOfEvent({ code: "KeyA" })).toBe(0x04);
    expect(keycodeOfEvent({ code: "Digit0" })).toBe(0x27);
    expect(keycodeOfEvent({ code: "Digit1" })).toBe(0x1e);
    expect(keycodeOfEvent({ code: "F13" })).toBe(0x68);
    expect(keycodeOfEvent({ code: "ShiftLeft" })).toBe(0xe1);
    expect(keycodeOfEvent({ code: "Fn" })).toBeUndefined();
  });
});
