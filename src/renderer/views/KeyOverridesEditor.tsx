/* eslint-disable no-bitwise */
/* Silakka54 Configurator -- Vial key overrides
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

/* Modifiers + a key send another key: Shift + Backspace = Delete. */
import React, { useCallback, useId, useState } from "react";
import { Switch } from "@Renderer/components/atoms/Switch";
import { Toggle } from "@Renderer/components/atoms/Toggle";
import { KeyField } from "../modules/KeyChooser";
import { EditPageProps, useVia } from "../modules/ViaPage";
import { EntryListEditor } from "../modules/ViaPage/EntryListEditor";
import {
  KO,
  KO_OPTIONS,
  KeyOverride,
  MODS,
  isEmptyKeyOverride,
  keyOverrideProblem,
  startKeyOverride,
  withTriggerMods,
} from "../../api/via/keyOverrides";

/* Several can be on at once, so a pressed toggle must stay clickable */
const toggleClass =
  "data-[state=on]:pointer-events-auto min-w-[52px] border border-solid border-gray-100 dark:border-gray-500 data-[state=on]:border-transparent dark:data-[state=on]:from-purple-100 dark:data-[state=on]:to-purple-300";

const ModPicker = ({ label, value, onChange }: { label: string; value: number; onChange: (mods: number) => void }) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-1">
    {MODS.map(m => (
      <Toggle
        key={m.bit}
        size="sm"
        className={toggleClass}
        pressed={(value & m.bit) !== 0}
        onPressedChange={on => onChange(on ? value | m.bit : value & ~m.bit)}
        aria-label={m.name}
        title={m.name}
      >
        {m.label}
      </Toggle>
    ))}
  </div>
);

type RowProps = { ko: KeyOverride; layerCount: number; change: (next: KeyOverride) => void };

const KeyOverrideRow = ({ ko, layerCount, change }: RowProps) => {
  const [open, setOpen] = useState(false);
  const id = useId();
  // any edit of an unused slot first makes it a working override
  const edit = (f: (k: KeyOverride) => KeyOverride) => change(f(startKeyOverride(ko)));
  const enabled = (ko.options & KO.ENABLED) !== 0;
  const problem = keyOverrideProblem(ko, layerCount);

  return (
    <>
      <label htmlFor={`${id}-on`} className="inline-flex items-center gap-2 w-[76px] text-xs font-semibold">
        <Switch
          id={`${id}-on`}
          aria-label="On"
          checked={enabled}
          onCheckedChange={on => edit(k => ({ ...k, options: on ? k.options | KO.ENABLED : k.options & ~KO.ENABLED }))}
          variant="default"
          size="sm"
        />
        <span aria-hidden="true">{enabled ? "On" : "Off"}</span>
      </label>
      <ModPicker label="Modifiers" value={ko.triggerMods} onChange={mods => edit(k => withTriggerMods(k, mods))} />
      <span className="text-gray-300" aria-hidden="true">
        +
      </span>
      <KeyField label="Trigger" plainOnly value={ko.trigger} onChange={code => edit(k => ({ ...k, trigger: code }))} />
      <span className="inline-flex items-center gap-3">
        <span className="text-gray-300 px-1" aria-hidden="true">
          =
        </span>
        <KeyField label="Sends" value={ko.replacement} onChange={code => edit(k => ({ ...k, replacement: code }))} />
      </span>
      <button
        type="button"
        className="text-xs font-semibold underline text-gray-400 dark:text-gray-200"
        aria-expanded={open}
        aria-controls={`${id}-more`}
        onClick={() => setOpen(o => !o)}
      >
        {open ? "Fewer options" : "More options"}
      </button>
      {problem && (
        <span className="text-xs text-red-200 font-semibold" role="note">
          {problem}
        </span>
      )}
      {open && (
        <div
          id={`${id}-more`}
          className="basis-full flex flex-col gap-4 pt-3 mt-1 border-t border-gray-100/60 dark:border-gray-600"
        >
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-200">On layers</span>
            <div role="group" aria-label="On layers" className="flex flex-wrap gap-1">
              {Array.from({ length: layerCount }, (_, n) => (
                <Toggle
                  // eslint-disable-next-line react/no-array-index-key
                  key={n}
                  size="sm"
                  className={toggleClass}
                  pressed={(ko.layers & (1 << n)) !== 0}
                  onPressedChange={on => edit(k => ({ ...k, layers: on ? k.layers | (1 << n) : k.layers & ~(1 << n) }))}
                  aria-label={`Layer ${n + 1}`}
                >
                  L{n + 1}
                </Toggle>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-200">
              Not while these are held
            </span>
            <ModPicker
              label="Negative modifiers"
              value={ko.negativeMods}
              onChange={mods => edit(k => ({ ...k, negativeMods: mods }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-200">
              Hide these from the key it sends
            </span>
            <ModPicker
              label="Suppressed modifiers"
              value={ko.suppressedMods}
              onChange={mods => edit(k => ({ ...k, suppressedMods: mods }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            {KO_OPTIONS.map(o => (
              <label key={o.bit} htmlFor={`${id}-o${o.bit}`} className="flex items-center gap-3 text-sm">
                <Switch
                  id={`${id}-o${o.bit}`}
                  checked={(ko.options & o.bit) !== 0}
                  onCheckedChange={on => edit(k => ({ ...k, options: on ? k.options | o.bit : k.options & ~o.bit }))}
                  variant="default"
                  size="sm"
                />
                {o.label}
              </label>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

const KeyOverridesEditor = ({ startContext, cancelContext, saveButtonRef, discardChangesButtonRef }: EditPageProps) => {
  const { via } = useVia();
  const count = useCallback(async () => (via ? (await via.entryCounts()).keyOverride : 0), [via]);
  const read = useCallback((i: number) => via.getKeyOverride(i), [via]);
  const write = useCallback((i: number, ko: KeyOverride) => via.setKeyOverride(i, ko), [via]);
  const layerCount = Math.min(via?.layerCount || 8, 16);

  return (
    <EntryListEditor<KeyOverride>
      startContext={startContext}
      cancelContext={cancelContext}
      saveButtonRef={saveButtonRef}
      discardChangesButtonRef={discardChangesButtonRef}
      title="Key Overrides"
      plural="key overrides"
      intro={
        <>
          Hold modifiers and press a key to send a different key instead, for example Shift + Backspace for Delete. The modifiers
          you hold are hidden from the key it sends, so that example sends a plain Delete. More options sets the layers it works
          on and when it activates.
        </>
      }
      count={count}
      read={read}
      write={write}
      isEmpty={isEmptyKeyOverride}
      entryName={i => `Override ${i}`}
      renderEntry={(ko, i, change) => <KeyOverrideRow ko={ko} layerCount={layerCount} change={change} />}
    />
  );
};

export default KeyOverridesEditor;
