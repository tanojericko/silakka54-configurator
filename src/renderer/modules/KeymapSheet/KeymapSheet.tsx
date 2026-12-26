/* Silakka54 Configurator -- printable keymap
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

/* Every layer that has keys on it, for the browser's Print or Save as PDF. Only shown when
 * printing (styles.css, .keymap-sheet). The editor's keycaps are layered for the screen theme,
 * so the sheet draws plain outlined keys at the same positions, with the editor's labels. */
import React from "react";
import { createPortal } from "react-dom";
import type { KeyType } from "@Renderer/types/layout";
import { KEYS } from "../../../api/hardware-silakka54/layout";
import { fitLabel } from "../../../api/hardware-silakka54/components/Keymap";

/* Kaleidoscope's "nothing here" and "fall through to the layer below" */
const BLANK = 0;
const TRANSPARENT = 65535;
export const isEmptyLayer = (keys: KeyType[]) => keys.every(k => !k || k.keyCode === BLANK || k.keyCode === TRANSPARENT);

/* the editor board's geometry (hardware-silakka54/components/Keymap.jsx) */
const UNIT = 66;
const KEY_SIZE = 57;
const MARGIN = 4;
const MIN_X = Math.min(...KEYS.map(k => k.x));
const MIN_Y = Math.min(...KEYS.map(k => k.y));
const WIDTH = Math.ceil((Math.max(...KEYS.map(k => k.x)) - MIN_X) * UNIT + KEY_SIZE + MARGIN * 2);
const HEIGHT = Math.ceil((Math.max(...KEYS.map(k => k.y)) - MIN_Y) * UNIT + KEY_SIZE + MARGIN * 2);

/* modifier+key labels like "Shift+" belong to the key label, as on the editor board */
const extraOf = (k: KeyType) =>
  React.isValidElement(k.extraLabel) || !String(k.extraLabel ?? "").includes("+") ? k.extraLabel : "";

const PrintBoard = ({ keys }: { keys: KeyType[] }) => (
  <svg className="keymap-sheet-board" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} xmlns="http://www.w3.org/2000/svg">
    {KEYS.map(pos => {
      const k = keys[pos.index];
      const code = k?.keyCode ?? BLANK;
      const trans = code === TRANSPARENT;
      return (
        <foreignObject
          key={pos.index}
          x={Math.round(MARGIN + (pos.x - MIN_X) * UNIT)}
          y={Math.round(MARGIN + (pos.y - MIN_Y) * UNIT)}
          width={KEY_SIZE}
          height={KEY_SIZE}
        >
          <div
            xmlns="http://www.w3.org/1999/xhtml"
            className={`ks-key${trans ? " ks-trans" : ""}${code === BLANK ? " ks-blank" : ""}`}
          >
            {trans ? (
              <span className="ks-label">▽</span>
            ) : (
              <>
                {extraOf(k) && <span className="ks-extra">{extraOf(k)}</span>}
                <span className="ks-label">{fitLabel(k?.label)}</span>
              </>
            )}
          </div>
        </foreignObject>
      );
    })}
  </svg>
);

type KeymapSheetProps = {
  layers: KeyType[][];
  layerName: (index: number) => string;
  title: string;
};

export const KeymapSheet = ({ layers, layerName, title }: KeymapSheetProps) => {
  const shown = layers.map((keys, i) => ({ keys, i })).filter(({ keys }) => !isEmptyLayer(keys));
  const date = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  return createPortal(
    <div className="keymap-sheet" aria-hidden="true">
      <header>
        <h1>{title}</h1>
        <p>
          {date}
          {shown.length < layers.length && ` · ${layers.length - shown.length} empty layers left out`} · ▽ uses the layer below
        </p>
      </header>
      {shown.map(({ keys, i }) => (
        <section key={i}>
          <h2>
            L{i + 1}
            {layerName(i) && layerName(i) !== `L${i + 1}` && <span> · {layerName(i)}</span>}
          </h2>
          <PrintBoard keys={keys} />
        </section>
      ))}
    </div>,
    document.body,
  );
};

export default KeymapSheet;
