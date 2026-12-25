import React from "react";
import { describe, it, expect } from "vitest";
import { fitLabel } from "./Keymap";

describe("fitLabel", () => {
  it("splits long compound words so they wrap like LEFT CTRL", () => {
    expect(fitLabel("BACKSPACE")).toBe("BACK SPACE");
    expect(fitLabel("CAPSWORD")).toBe("CAPS WORD");
    expect(fitLabel("PAGEDOWN")).toBe("PAGE DOWN");
  });

  it("leaves short words and words that already wrap alone", () => {
    expect(fitLabel("ENTER")).toBe("ENTER");
    expect(fitLabel("LEFT CTRL")).toBe("LEFT CTRL");
    expect(fitLabel("A")).toBe("A");
  });

  it("shrinks other long single words", () => {
    const out = fitLabel("CONTEXTMENU");
    expect(React.isValidElement(out)).toBe(true);
  });

  it("passes non-text labels through", () => {
    const icon = <svg />;
    expect(fitLabel(icon)).toBe(icon);
  });
});
