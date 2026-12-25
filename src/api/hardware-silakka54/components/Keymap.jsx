// -*- mode: js-jsx -*-
/* Bazecor -- Silakka54 keyboard drawing.
 *
 * Unlike the hand-drawn Dygma boards, every key is placed from the Vial
 * layout in ../layout.ts, so the drawing always matches the firmware's matrix.
 */
import React from "react";
import Key from "../../hardware/Key";
import { KEYS } from "../layout";

const UNIT = 66; // px per keyboard unit
const KEY_SIZE = 57;
const MARGIN = 40;
const WIDTH = Math.ceil(13.25 * UNIT + MARGIN * 2);
const HEIGHT = Math.ceil(5.75 * UNIT + MARGIN * 2);

const contrastText = color => {
  const c = String(color).match(/\d+/g);
  if (!c || c.length < 3) return "#000";
  return c[0] < 131 && c[1] < 131 ? "#FFF" : "#000";
};

/* Key labels wrap at spaces ("LEFT CTRL" takes two lines), but one long word
 * ("BACKSPACE") runs off the key. Split known compounds where a person would,
 * and shrink any other long single word so it fits. */
const COMPOUND = /^(BACK|CAPS|PAGE|PRINT|SCROLL|NUM|LAYER|SPACE|CALC|REPEAT)(.{3,})$/;
const LONG_WORD = 6;

export const fitLabel = label => {
  if (typeof label !== "string" || label.includes(" ") || label.length <= LONG_WORD) return label;
  const parts = label.match(COMPOUND);
  if (parts) return `${parts[1]} ${parts[2]}`;
  return <span className="text-[0.72em] leading-tight break-all">{label}</span>;
};

function KeymapSilakka54(props) {
  const { keymap, colormap, palette, selectedKey, darkMode, index: layer, onKeySelect, className } = props;
  const keys = keymap || [];
  const colors = palette && palette.length > 0 ? palette : [{ rgb: "rgb(255, 255, 255)" }];

  const label = i => keys[i] || { keyCode: 0, label: "", extraLabel: "" };
  const colorOf = led => {
    const ci = colormap ? colormap[led] : 0;
    return colors[ci]?.rgb ?? colors[0].rgb;
  };
  // Defy/Raise drop modifier-combo tops ("C+A+") from the centre: the modifier badges show them
  const extraOf = l => (React.isValidElement(l.extraLabel) || !String(l.extraLabel ?? "").includes("+") ? l.extraLabel : "");

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit="1.5"
      clipRule="evenodd"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={className || "layer"}
      width={WIDTH}
      height={HEIGHT}
    >
      <g id="keyshapes">
        {KEYS.map(k => {
          const l = label(k.index);
          const selected = selectedKey === k.index;
          const fill = colorOf(k.led);
          return (
            <Key
              key={k.index}
              keyType="regularKey"
              id={`R${k.row}C${k.col}_keyshape`}
              onClick={onKeySelect}
              className="key"
              width={KEY_SIZE}
              height={KEY_SIZE}
              x={Math.round(MARGIN + k.x * UNIT)}
              y={Math.round(MARGIN + k.y * UNIT)}
              fill={fill}
              stroke={selected ? (darkMode ? "#fff" : "#000") : "#b3b3b3"}
              strokeWidth={selected ? "3.0" : "1.5"}
              dataLedIndex={k.led}
              dataKeyIndex={k.index}
              dataLayer={layer}
              contrastText={contrastText(fill)}
              centerPrimary={fitLabel(l.label)}
              centerExtra={extraOf(l)}
              keyCode={l.keyCode}
              selectedKey={l}
            />
          );
        })}
      </g>
    </svg>
  );
}

export default KeymapSilakka54;
