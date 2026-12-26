import React, { useEffect, useMemo, useState } from "react";

import Heading from "@Renderer/components/atoms/Heading";
import { Button } from "@Renderer/components/atoms/Button";
import { useDevice } from "@Renderer/DeviceContext";
import { QK, QMK_PICKER_KEYS, qmkToKaleidoscope } from "../../../api/via/keycodes";
import type ViaKeyboard from "../../../api/via/ViaKeyboard";

interface QmkTabProps {
  keyCode: { base: number; modified: number } | undefined;
  onKeySelect: (keycode: number) => void;
  disabled?: boolean;
}

/* Buttons beyond this many get unwieldy; Vial keyboards often have 16 or 32 slots */
const MAX_SLOTS = 32;

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-4">
    <Heading headingLevel={4} renderAs="h4" className="text-sm mb-1">
      {title}
    </Heading>
    <div className="flex flex-wrap gap-1 items-center">{children}</div>
  </section>
);

/* QMK-only keys, for keyboards driven through VIA (e.g. Silakka54): quantum keys, and this
 * keyboard's Vial macros and tap dances. */
const QmkTab = ({ keyCode, onKeySelect, disabled }: QmkTabProps) => {
  const { state } = useDevice();
  const via = state.currentDevice?.port as ViaKeyboard | undefined;
  const [macroCount, setMacroCount] = useState(0);
  const [tapDanceCount, setTapDanceCount] = useState(0);

  useEffect(() => {
    if (!via) return;
    via
      .macroCount()
      .then(setMacroCount)
      .catch((): undefined => undefined);
    via
      .entryCounts()
      .then(c => setTapDanceCount(c.tapDance))
      .catch((): undefined => undefined);
  }, [via]);

  const KC = useMemo(
    () => (keyCode?.base !== undefined && keyCode?.modified !== undefined ? keyCode.base + keyCode.modified : undefined),
    [keyCode],
  );
  const keyButton = (q: number, label: string, wide = true) => {
    const code = qmkToKaleidoscope(q);
    return (
      <Button
        key={q}
        variant="config"
        size="sm"
        className={`${wide ? "w-[118px]" : "w-[56px]"} h-9 text-ssm text-center`}
        selected={KC === code}
        onClick={() => onKeySelect(code)}
      >
        {label}
      </Button>
    );
  };

  return (
    <div className={`tabsQmk ${disabled ? "opacity-50 pointer-events-none" : ""}`}>
      <div className="tabContentWrapper">
        <Heading headingLevel={3} renderAs="h3" className="text-base mb-1">
          QMK keys
        </Heading>
        <p className="text-ssm font-medium text-gray-400 dark:text-gray-200 mb-3">
          Keys only QMK firmware has. Bootloader restarts the half you are plugged into as a UF2 drive, ready for new firmware.
        </p>
        <Section title="Quantum">{QMK_PICKER_KEYS.map(({ q, label }) => keyButton(q, label))}</Section>
        {macroCount > 0 && (
          <Section title="Macros (edit them under Macros)">
            {Array.from({ length: Math.min(macroCount, MAX_SLOTS) }, (_, i) => keyButton(QK.MACRO + i, `M${i}`, false))}
          </Section>
        )}
        {tapDanceCount > 0 && (
          <Section title="Tap dance (edit them under Tap Dance)">
            {Array.from({ length: Math.min(tapDanceCount, MAX_SLOTS) }, (_, i) => keyButton(QK.TAP_DANCE + i, `TD ${i}`, false))}
          </Section>
        )}
      </div>
    </div>
  );
};

export default QmkTab;
