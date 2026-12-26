/* Silakka54 Configurator -- Vial tap dance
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

/* One key, up to four actions: tap, hold, double tap, tap then hold. */
import React, { useCallback } from "react";
import { KeyField } from "../modules/KeyChooser";
import { EditPageProps, useVia } from "../modules/ViaPage";
import { EntryListEditor } from "../modules/ViaPage/EntryListEditor";
import type { TapDance } from "../../api/via/ViaKeyboard";

const SLOTS: Array<{ key: keyof Omit<TapDance, "tappingTerm">; label: string }> = [
  { key: "onTap", label: "Tap" },
  { key: "onHold", label: "Hold" },
  { key: "onDoubleTap", label: "Double tap" },
  { key: "onTapHold", label: "Tap, then hold" },
];

const TapDanceEditor = ({ startContext, cancelContext, saveButtonRef, discardChangesButtonRef }: EditPageProps) => {
  const { via } = useVia();
  const count = useCallback(async () => (via ? (await via.entryCounts()).tapDance : 0), [via]);
  const read = useCallback((i: number) => via.getTapDance(i), [via]);
  const write = useCallback((i: number, td: TapDance) => via.setTapDance(i, td), [via]);

  return (
    <EntryListEditor<TapDance>
      startContext={startContext}
      cancelContext={cancelContext}
      saveButtonRef={saveButtonRef}
      discardChangesButtonRef={discardChangesButtonRef}
      title="Tap Dance"
      plural="tap dances"
      intro={
        <>
          A tap dance key does something different when tapped, held, double-tapped, or tapped then held. Leave a slot on None to
          skip it. Tapping term 0 uses the one from QMK Settings. To put a tap dance on a key, pick it in the Layout Editor under
          QMK, Tap dance.
        </>
      }
      count={count}
      read={read}
      write={write}
      isEmpty={td => SLOTS.every(s => td[s.key] === 0)}
      entryName={i => `TD ${i}`}
      renderEntry={(td, i, change) => (
        <>
          {SLOTS.map(s => (
            <KeyField key={s.key} label={s.label} value={td[s.key]} onChange={code => change({ ...td, [s.key]: code })} />
          ))}
          <label
            htmlFor={`td-term-${i}`}
            className="flex flex-col text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-300"
          >
            Tapping term
            <span className="flex items-center gap-1 mt-0.5 normal-case text-sm text-gray-600 dark:text-gray-25">
              <input
                id={`td-term-${i}`}
                type="number"
                min={0}
                max={10000}
                value={td.tappingTerm}
                onChange={e => change({ ...td, tappingTerm: Math.max(0, Math.min(10000, Number(e.target.value) || 0)) })}
                className="w-24 h-9 px-2 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-800 tabular-nums"
                aria-label={`TD ${i} tapping term in milliseconds`}
              />
              ms
            </span>
          </label>
        </>
      )}
    />
  );
};

export default TapDanceEditor;
