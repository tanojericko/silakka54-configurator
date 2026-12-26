import { describe, it, expect } from "vitest";
import { toVil, fromVil, Backup } from "./vil";

const backup: Backup = {
  layout: [
    [
      [0x29, 0x1e, -1],
      [0x412c, 0x2104, 0x5221],
    ],
    [
      [0x01, 0x7c00, -1],
      [0x01, 0x01, 0x01],
    ],
  ],
  macros: [[{ type: "text", text: "hello" }], []],
  tapDance: [{ onTap: 0x04, onHold: 0xe0, onDoubleTap: 0x05, onTapHold: 0, tappingTerm: 200 }],
  combos: [{ keys: [0x04, 0x05, 0, 0], output: 0x29 }],
  keyOverrides: [[0x2a, 0x00, 0x4c, 0x00, 0xff, 0xff, 0x02, 0, 0, 0x81]],
  settings: { 7: 200, 26: 1 },
  layerNames: ["Base", "Nav"],
  uid: BigInt("5751052468380487831"),
};

describe(".vil backups", () => {
  it("writes Vial's structure with keycode names", () => {
    const data = JSON.parse(toVil(backup).replace(/"uid": (\d+)/, '"uid": "$1"'));
    expect(data.version).toBe(1);
    expect(data.layout[0][0]).toEqual(["KC_ESCAPE", "KC_1", -1]);
    expect(data.layout[0][1]).toEqual(["LT1(KC_SPACE)", "LCTL_T(KC_A)", "MO(1)"]);
    expect(data.layout[1][0][1]).toBe("QK_BOOT");
    expect(data.macro[0]).toEqual([["text", "hello"]]);
    expect(data.tap_dance[0]).toEqual(["KC_A", "KC_LCTRL", "KC_B", "KC_NO", 200]);
    expect(data.combo[0]).toEqual(["KC_A", "KC_B", "KC_NO", "KC_NO", "KC_ESCAPE"]);
    expect(data.key_override[0]).toMatchObject({ trigger: "KC_BSPACE", replacement: "KC_DELETE", layers: 0xffff, options: 0x81 });
    expect(data.settings).toEqual({ 7: 200, 26: 1 });
  });

  it("keeps the 64-bit uid exact", () => {
    expect(toVil(backup)).toContain('"uid": 5751052468380487831');
    expect(fromVil(toVil(backup)).uid).toBe(backup.uid);
  });

  it("reads back what it writes", () => {
    expect(fromVil(toVil(backup))).toEqual({ ...backup, viaProtocol: 9, vialProtocol: 6 });
  });

  it("reads a file written by Vial, with aliases and missing parts", () => {
    const vial = `{"version": 1, "uid": 123, "layout": [[["KC_ESC", "LT(1, KC_SPC)", -1]]],
      "macro": [[["tap", "KC_LCTL", "KC_C"], ["delay", 50]]], "settings": {"7": 180}}`;
    const b = fromVil(vial);
    expect(b.layout).toEqual([[[0x29, 0x412c, -1]]]);
    expect(b.macros[0]).toEqual([
      { type: "tap", keys: [0xe0, 0x06] },
      { type: "delay", ms: 50 },
    ]);
    expect(b.settings).toEqual({ 7: 180 });
    expect(b.tapDance).toEqual([]);
  });

  it("says what is wrong with a bad file", () => {
    expect(() => fromVil("not json")).toThrow(/not valid JSON/);
    expect(() => fromVil("{}")).toThrow(/no "layout"/);
    expect(() => fromVil('{"layout": [[["KC_A", "KC_NOPE"]]]}')).toThrow(/Layer 1, row 0, column 1: unknown keycode "KC_NOPE"/);
  });
});
