import React, { useMemo } from "react";

import Heading from "@Renderer/components/atoms/Heading";
import { Button } from "@Renderer/components/atoms/Button";
import { QMK_PICKER_KEYS, qmkToKaleidoscope } from "../../../api/via/keycodes";

interface QmkTabProps {
  keyCode: { base: number; modified: number } | undefined;
  onKeySelect: (keycode: number) => void;
  disabled?: boolean;
}

/* QMK-only keys, for keyboards Bazecor drives through VIA (e.g. Silakka54). */
const QmkTab = ({ keyCode, onKeySelect, disabled }: QmkTabProps) => {
  const KC = useMemo(
    () => (keyCode?.base !== undefined && keyCode?.modified !== undefined ? keyCode.base + keyCode.modified : undefined),
    [keyCode],
  );
  return (
    <div className={`tabsQmk ${disabled ? "opacity-50 pointer-events-none" : ""}`}>
      <div className="tabContentWrapper">
        <Heading headingLevel={3} renderAs="h3" className="text-base mb-1">
          QMK keys
        </Heading>
        <p className="text-ssm font-medium text-gray-400 dark:text-gray-200 mb-3">
          Keys only QMK firmware has. Bootloader restarts the half you are plugged into as a UF2 drive, ready for new firmware.
        </p>
        <div className="flex flex-wrap gap-1 items-center">
          {QMK_PICKER_KEYS.map(({ q, label }) => {
            const code = qmkToKaleidoscope(q);
            return (
              <Button
                key={q}
                variant="config"
                size="sm"
                className="w-[118px] h-9 text-ssm text-center"
                selected={KC === code}
                onClick={() => onKeySelect(code)}
              >
                {label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default QmkTab;
