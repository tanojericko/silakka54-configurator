import { describe, it, expect } from "vitest";
import { decodeMacros, encodeMacros, encodeMacro, decodeMacro, macroToVil, macroFromVil, macrosSize, Macro } from "./macros";

describe("Vial macro buffer", () => {
  const sample: Macro = [
    { type: "text", text: "Hi " },
    { type: "tap", keys: [0x04, 0x05] },
    { type: "down", keys: [0xe1] },
    { type: "tap", keys: [0x0106] }, // LCTL(KC_C): 16-bit
    { type: "up", keys: [0xe1] },
    { type: "delay", ms: 300 },
    { type: "tap", keys: [0x0100] }, // low byte 0: stored as 0xFF01
  ];

  it("encodes like the firmware decodes", () => {
    expect(encodeMacro(sample)).toEqual([
      0x48,
      0x69,
      0x20,
      1,
      1,
      0x04,
      1,
      1,
      0x05,
      1,
      2,
      0xe1,
      1,
      5,
      0x06,
      0x01,
      1,
      3,
      0xe1,
      1,
      4,
      (300 % 255) + 1,
      Math.floor(300 / 255) + 1,
      1,
      5,
      0x01,
      0xff,
    ]);
  });

  it("round-trips through the buffer, macro by macro", () => {
    const macros: Macro[] = [sample, [], [{ type: "text", text: "two" }]];
    const buffer = encodeMacros(macros, 64);
    expect(buffer.length).toBe(64);
    expect(decodeMacros(buffer, 3)).toEqual(macros);
    expect(macrosSize(macros)).toBe(encodeMacro(sample).length + 1 + 1 + 4);
  });

  it("refuses macros that do not fit", () => {
    expect(() => encodeMacros([[{ type: "text", text: "x".repeat(10) }]], 8)).toThrow(/room for 8/);
  });

  it("drops what the firmware cannot type or store", () => {
    expect(encodeMacro([{ type: "text", text: "é a" }])).toEqual([0x20, 0x61]);
    expect(encodeMacro([{ type: "tap", keys: [0] }])).toEqual([]);
  });

  it("reads an empty, zeroed buffer as empty macros", () => {
    expect(decodeMacros(new Uint8Array(16), 4)).toEqual([[], [], [], []]);
  });

  it("decodes 16-bit keys stored with the 0xFF prefix", () => {
    expect(decodeMacro([1, 6, 0x02, 0xff])).toEqual([{ type: "down", keys: [0x0200] }]);
  });
});

describe(".vil macro actions", () => {
  it("writes Vial's action lists and reads them back", () => {
    const m: Macro = [
      { type: "text", text: "abc" },
      { type: "tap", keys: [0x04, 0x2c] },
      { type: "delay", ms: 100 },
    ];
    const vil = macroToVil(m);
    expect(vil).toEqual([
      ["text", "abc"],
      ["tap", "KC_A", "KC_SPACE"],
      ["delay", 100],
    ]);
    expect(macroFromVil(vil)).toEqual(m);
  });

  it("skips unknown action tags", () => {
    expect(macroFromVil([["beep"], ["text", "x"]])).toEqual([{ type: "text", text: "x" }]);
  });
});
