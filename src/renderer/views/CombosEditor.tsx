/* Silakka54 Configurator -- Vial combos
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

/* Press up to four keys together to get another one. */
import React, { useCallback } from "react";
import { KeyField } from "../modules/KeyChooser";
import { EditPageProps, useVia } from "../modules/ViaPage";
import { EntryListEditor } from "../modules/ViaPage/EntryListEditor";
import type { Combo } from "../../api/via/ViaKeyboard";

const CombosEditor = ({ startContext, cancelContext, saveButtonRef, discardChangesButtonRef }: EditPageProps) => {
  const { via } = useVia();
  const count = useCallback(async () => (via ? (await via.entryCounts()).combo : 0), [via]);
  const read = useCallback((i: number) => via.getCombo(i), [via]);
  const write = useCallback((i: number, c: Combo) => via.setCombo(i, c), [via]);

  return (
    <EntryListEditor<Combo>
      startContext={startContext}
      cancelContext={cancelContext}
      saveButtonRef={saveButtonRef}
      discardChangesButtonRef={discardChangesButtonRef}
      title="Combos"
      plural="combos"
      intro={
        <>
          Press the keys of a combo at the same time to get its result instead, for example J and K together for Escape. A combo
          matches what the keys do, not where they are, so pick the keys as they are on the layer you type on. Two keys is usual;
          leave the others on None. The time allowed to press them is in QMK Settings, Combos.
        </>
      }
      count={count}
      read={read}
      write={write}
      isEmpty={c => c.keys.every(k => k === 0) && c.output === 0}
      entryName={i => `Combo ${i}`}
      renderEntry={(c, i, change) => (
        <>
          {c.keys.map((k, n) => (
            <React.Fragment
              // eslint-disable-next-line react/no-array-index-key
              key={n}
            >
              {n > 0 && (
                <span className="text-gray-300" aria-hidden="true">
                  +
                </span>
              )}
              <KeyField
                label={`Key ${n + 1}`}
                value={k}
                onChange={code => change({ ...c, keys: c.keys.map((x, j) => (j === n ? code : x)) as Combo["keys"] })}
              />
            </React.Fragment>
          ))}
          <span className="inline-flex items-center gap-3">
            <span className="text-gray-300 px-1" aria-hidden="true">
              =
            </span>
            <KeyField label="Result" value={c.output} onChange={code => change({ ...c, output: code })} />
          </span>
          {c.keys.filter(k => k !== 0).length === 1 && (
            <span className="text-xs text-red-200 font-semibold" role="note">
              Combo {i} needs at least two keys
            </span>
          )}
        </>
      )}
    />
  );
};

export default CombosEditor;
