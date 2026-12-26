/* Silakka54 Configurator -- Vial macros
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

/* Edits the keyboard's Vial macros (M0, M1 ...). A macro is a list of steps:
 * type text, tap / press / release a key, wait. Vial only stores macros once
 * unlocked, so saving goes through the unlock. */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import log from "electron-log/renderer";
import { toast } from "react-toastify";
import { PageHeader } from "@Renderer/modules/PageHeader";
import { Button } from "@Renderer/components/atoms/Button";
import Heading from "@Renderer/components/atoms/Heading";
import ToastMessage from "@Renderer/components/atoms/ToastMessage";
import LogoLoader from "@Renderer/components/atoms/loader/LogoLoader";
import { KeyField } from "../modules/KeyChooser";
import { useVialUnlock, useUnlockKeyNames, UnlockPanel } from "../modules/VialUnlock";
import { EditPageProps, useUnsaved, useVia } from "../modules/ViaPage";
import { Macro, MacroAction, MAX_DELAY_MS, isTypable, macrosSize } from "../../api/via/macros";
import { keycodeLabel } from "../../api/via/qmkNames";

type Step = { id: number; action: MacroAction };
let lastId = 0;
const newId = () => {
  lastId += 1;
  return lastId;
};

/* One key per step while editing: "tap A, B" becomes two tap steps */
const toSteps = (macro: Macro): Step[] =>
  macro.flatMap(a =>
    a.type === "tap" || a.type === "down" || a.type === "up"
      ? a.keys.map(k => ({ id: newId(), action: { type: a.type, keys: [k] } as MacroAction }))
      : [{ id: newId(), action: a }],
  );
const toMacro = (steps: Step[]): Macro => steps.map(s => s.action);

const STEP_TYPES: Array<{ type: MacroAction["type"]; name: string }> = [
  { type: "text", name: "Type text" },
  { type: "tap", name: "Tap key" },
  { type: "down", name: "Press key" },
  { type: "up", name: "Release key" },
  { type: "delay", name: "Wait" },
];
const newAction = (type: MacroAction["type"]): MacroAction => {
  if (type === "text") return { type, text: "" };
  if (type === "delay") return { type, ms: 100 };
  return { type, keys: [0x04] };
};

const summary = (macro: Macro) => {
  if (macro.length === 0) return "Empty";
  return macro
    .map(a => {
      if (a.type === "text") return `“${a.text}”`;
      if (a.type === "delay") return `${a.ms} ms`;
      return a.keys.map(keycodeLabel).join(" ");
    })
    .join(" · ");
};

const MacrosEditor = ({ startContext, cancelContext, saveButtonRef, discardChangesButtonRef }: EditPageProps) => {
  const { via } = useVia();
  const unlock = useVialUnlock(via);
  const unlockNames = useUnlockKeyNames(via, unlock.keys);
  const [loaded, setLoaded] = useState<Macro[] | null>(null);
  const [macros, setMacros] = useState<Step[][]>([]);
  const [size, setSize] = useState(0);
  const [selected, setSelected] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveAsked, setSaveAsked] = useState(false);

  const load = useCallback(async () => {
    if (!via) return;
    const r = await via.readMacros();
    setLoaded(r.macros);
    setMacros(r.macros.map(toSteps));
    setSize(r.size);
  }, [via]);

  useEffect(() => {
    load().catch(e => {
      log.warn("Macros: read failed", e);
      setLoaded([]);
    });
  }, [load]);

  const current = useMemo(() => macros.map(toMacro), [macros]);
  const used = macrosSize(current);
  const dirty = loaded !== null && JSON.stringify(current) !== JSON.stringify(loaded.map(m => toMacro(toSteps(m))));
  useUnsaved(dirty, { startContext, cancelContext });

  const update = (fn: (steps: Step[]) => Step[]) => setMacros(all => all.map((m, i) => (i === selected ? fn(m) : m)));
  const setAction = (id: number, action: MacroAction) => update(steps => steps.map(s => (s.id === id ? { ...s, action } : s)));
  const move = (id: number, by: number) =>
    update(steps => {
      const i = steps.findIndex(s => s.id === id);
      const j = i + by;
      if (j < 0 || j >= steps.length) return steps;
      const next = [...steps];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const save = async () => {
    if (!via) return;
    if (unlock.phase !== "unlocked") {
      setSaveAsked(true);
      return;
    }
    setSaving(true);
    try {
      await via.writeMacros(current);
      await load();
      setSaveAsked(false);
      toast.success(<ToastMessage title="Macros saved" content="They are stored on the keyboard." />, {
        autoClose: 2000,
        icon: "",
      });
    } catch (e) {
      toast.error(<ToastMessage title="Macros not saved" content={(e as Error).message} />, { icon: "" });
    } finally {
      setSaving(false);
    }
  };

  // Once unlocked after Save was asked, finish the save
  useEffect(() => {
    if (saveAsked && unlock.phase === "unlocked") save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveAsked, unlock.phase]);

  if (loaded === null) return <LogoLoader centered />;

  const steps = macros[selected] ?? [];
  const full = size > 0 && used > size;

  return (
    <div className="px-3 h-full">
      <PageHeader
        text="Macros"
        contentSelector={false}
        showSaving
        saveContext={save}
        destroyContext={() => setMacros(loaded.map(toSteps))}
        inContext={dirty && !full}
        isSaving={saving}
        saveButtonRef={saveButtonRef}
        discardChangesButtonRef={discardChangesButtonRef}
      />
      <div className="max-w-6xl mx-auto pt-6 pb-10">
        {loaded.length === 0 ? (
          <p className="text-base font-semibold text-gray-400 dark:text-gray-200">This keyboard’s firmware has no macros.</p>
        ) : (
          <>
            {saveAsked && unlock.phase !== "unlocked" && (
              <div className="mb-5 p-4 rounded-regular bg-white/60 dark:bg-gray-700/50">
                <UnlockPanel
                  unlock={unlock}
                  reason="Vial only saves macros once unlocked, so nothing can change what your keyboard types behind your back. Your changes are kept and saved as soon as it is unlocked."
                  keyNames={unlockNames}
                />
              </div>
            )}
            <div className="flex flex-col lg:flex-row gap-6 items-stretch lg:items-start">
              <nav aria-label="Macros" className="w-full lg:w-64 shrink-0 flex flex-row flex-wrap lg:flex-col gap-1">
                {current.map((m, i) => (
                  <button
                    type="button"
                    // eslint-disable-next-line react/no-array-index-key
                    key={i}
                    onClick={() => setSelected(i)}
                    aria-current={i === selected}
                    className={`text-left px-4 py-3 rounded-[6px] transition-colors min-w-[120px] max-w-[220px] lg:max-w-none ${
                      i === selected ? "bg-white dark:bg-gray-700 shadow-sm" : "hover:bg-white/50 dark:hover:bg-gray-700/40"
                    }`}
                  >
                    <span className="block text-sm font-semibold">M{i}</span>
                    <span className="block text-xs text-gray-400 dark:text-gray-300 truncate">{summary(m)}</span>
                  </button>
                ))}
                <p
                  className={`basis-full text-xs mt-3 px-1 ${full ? "text-red-200 font-semibold" : "text-gray-400 dark:text-gray-300"}`}
                >
                  {used} of {size} bytes used{full ? ": remove some steps to save" : ""}
                </p>
              </nav>
              <section className="flex-1 min-w-0" aria-label={`Macro M${selected}`}>
                <Heading headingLevel={3} renderAs="h3" className="text-lg mb-1">
                  M{selected}
                </Heading>
                <p className="text-sm text-gray-400 dark:text-gray-200 mb-4">
                  Steps run top to bottom. To put this macro on a key, pick it in the Layout Editor under QMK, Macros.
                </p>
                <ol className="list-none p-0 m-0 flex flex-col gap-2">
                  {steps.map((s, i) => (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-center gap-3 p-3 rounded-[6px] bg-white/70 dark:bg-gray-700/50"
                    >
                      <span className="w-6 text-sm font-semibold text-gray-400 tabular-nums">{i + 1}</span>
                      <select
                        value={s.action.type}
                        onChange={e => setAction(s.id, newAction(e.target.value as MacroAction["type"]))}
                        aria-label={`Step ${i + 1} kind`}
                        className="h-9 px-2 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm"
                      >
                        {STEP_TYPES.map(t => (
                          <option key={t.type} value={t.type}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                      {s.action.type === "text" && (
                        <input
                          value={s.action.text}
                          onChange={e => setAction(s.id, { type: "text", text: [...e.target.value].filter(isTypable).join("") })}
                          placeholder="Text to type"
                          aria-label={`Step ${i + 1} text`}
                          className="flex-1 min-w-[200px] h-9 px-3 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm"
                        />
                      )}
                      {(s.action.type === "tap" || s.action.type === "down" || s.action.type === "up") && (
                        <KeyField
                          label={STEP_TYPES.find(t => t.type === s.action.type)?.name ?? "Key"}
                          value={s.action.keys[0]}
                          onChange={code => setAction(s.id, { type: (s.action as { type: "tap" }).type, keys: [code] })}
                        />
                      )}
                      {s.action.type === "delay" && (
                        <label htmlFor={`delay-${s.id}`} className="flex items-center gap-2 text-sm">
                          <input
                            id={`delay-${s.id}`}
                            type="number"
                            min={0}
                            max={MAX_DELAY_MS}
                            value={s.action.ms}
                            onChange={e =>
                              setAction(s.id, {
                                type: "delay",
                                ms: Math.max(0, Math.min(MAX_DELAY_MS, Number(e.target.value) || 0)),
                              })
                            }
                            className="w-28 h-9 px-3 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-800 tabular-nums"
                            aria-label={`Step ${i + 1} wait in milliseconds`}
                          />
                          ms
                        </label>
                      )}
                      <span className="ml-auto flex gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => move(s.id, -1)}
                          disabled={i === 0}
                          aria-label={`Move step ${i + 1} up`}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => move(s.id, 1)}
                          disabled={i === steps.length - 1}
                          aria-label={`Move step ${i + 1} down`}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => update(st => st.filter(x => x.id !== s.id))}
                          aria-label={`Remove step ${i + 1}`}
                        >
                          Remove
                        </Button>
                      </span>
                    </li>
                  ))}
                </ol>
                {steps.length === 0 && (
                  <p className="text-sm text-gray-400 dark:text-gray-300 mt-1">This macro is empty. Add a step.</p>
                )}
                <div className="flex flex-wrap gap-2 mt-4">
                  {STEP_TYPES.map(t => (
                    <Button
                      key={t.type}
                      variant="config"
                      size="sm"
                      onClick={() => update(st => [...st, { id: newId(), action: newAction(t.type) }])}
                    >
                      + {t.name}
                    </Button>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default MacrosEditor;
