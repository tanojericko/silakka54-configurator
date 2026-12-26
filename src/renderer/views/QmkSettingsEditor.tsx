/* Silakka54 Configurator -- QMK settings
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

/* The firmware settings Vial can change live: tapping term, permissive hold,
 * chordal hold, combo time out ... Only the ones the keyboard reports show. */
import React, { useCallback, useEffect, useState } from "react";
import log from "electron-log/renderer";
import { toast } from "react-toastify";
import { PageHeader } from "@Renderer/modules/PageHeader";
import { Button } from "@Renderer/components/atoms/Button";
import { Switch } from "@Renderer/components/atoms/Switch";
import { Card, CardContent, CardHeader, CardTitle } from "@Renderer/components/atoms/Card";
import ToastMessage from "@Renderer/components/atoms/ToastMessage";
import LogoLoader from "@Renderer/components/atoms/loader/LogoLoader";
import { EditPageProps, useUnsaved, useVia } from "../modules/ViaPage";
import { SETTING_TABS, SettingField, fieldValue, withField } from "../../api/via/qmkSettings";

type Values = { [qsid: number]: number };

const QmkSettingsEditor = ({ startContext, cancelContext, saveButtonRef, discardChangesButtonRef }: EditPageProps) => {
  const { via } = useVia();
  const [supported, setSupported] = useState<number[] | null>(null);
  const [loaded, setLoaded] = useState<Values>({});
  const [values, setValues] = useState<Values>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!via) return;
    const qsids = await via.supportedSettings();
    const v: Values = {};
    for (const q of qsids) v[q] = await via.getSetting(q); // eslint-disable-line no-await-in-loop
    setSupported(qsids);
    setLoaded(v);
    setValues(v);
  }, [via]);

  useEffect(() => {
    load().catch(e => {
      log.warn("QMK settings: read failed", e);
      setSupported([]);
    });
  }, [load]);

  const changed = Object.keys(values)
    .map(Number)
    .filter(q => values[q] !== loaded[q]);
  const dirty = changed.length > 0;
  useUnsaved(dirty, { startContext, cancelContext });

  const save = async () => {
    setSaving(true);
    try {
      for (const q of changed) await via.setSetting(q, values[q]); // eslint-disable-line no-await-in-loop
      await load();
      toast.success(<ToastMessage title="Settings saved" content="The keyboard uses them right away." />, {
        autoClose: 2000,
        icon: "",
      });
    } catch (e) {
      toast.error(<ToastMessage title="Settings not saved" content={(e as Error).message} />, { icon: "" });
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    // eslint-disable-next-line no-alert
    if (!window.confirm("Put every QMK setting back to the firmware's defaults? Your keymap stays as it is.")) return;
    await via.resetSettings();
    await load();
    toast.success(<ToastMessage title="Settings reset" content="Back to the firmware's defaults." />, {
      autoClose: 2000,
      icon: "",
    });
  };

  if (supported === null) return <LogoLoader centered />;

  const set = (field: SettingField, v: number | boolean) =>
    setValues(all => ({ ...all, [field.qsid]: withField(field, all[field.qsid] ?? 0, v) }));

  const tabs = SETTING_TABS.map(t => ({ ...t, fields: t.fields.filter(f => supported.includes(f.qsid)) })).filter(
    t => t.fields.length > 0,
  );

  return (
    <div className="px-3 h-full">
      <PageHeader
        text="QMK Settings"
        contentSelector={false}
        showSaving
        saveContext={save}
        destroyContext={() => setValues(loaded)}
        inContext={dirty}
        isSaving={saving}
        saveButtonRef={saveButtonRef}
        discardChangesButtonRef={discardChangesButtonRef}
      />
      <div className="max-w-3xl mx-auto pt-6 pb-10 flex flex-col gap-4">
        {tabs.length === 0 ? (
          <p className="text-base font-semibold text-gray-400 dark:text-gray-200">
            This keyboard’s firmware has no QMK settings.
          </p>
        ) : (
          <>
            {tabs.map(t => (
              <Card key={t.name} variant="default">
                <CardHeader>
                  <CardTitle variant="default">{t.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col">
                    {t.fields.map(f => {
                      const id = `qs-${f.qsid}-${f.type === "boolean" ? (f.bit ?? "b") : "i"}`;
                      const v = fieldValue(f, values[f.qsid] ?? 0);
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-6 py-3 border-b-[1px] border-gray-50 dark:border-gray-700 last:border-b-0"
                        >
                          <div className="min-w-0">
                            <label htmlFor={id} className="m-0 text-sm font-semibold tracking-tight">
                              {f.title}
                            </label>
                            {f.help && <p className="text-xs text-gray-400 dark:text-gray-300 m-0 mt-0.5">{f.help}</p>}
                          </div>
                          {f.type === "boolean" ? (
                            <Switch id={id} checked={v as boolean} onCheckedChange={c => set(f, c)} variant="default" size="sm" />
                          ) : (
                            <span className="flex items-center gap-2 shrink-0 text-sm">
                              <input
                                id={id}
                                type="number"
                                min={f.min}
                                max={f.max}
                                value={v as number}
                                onChange={e => set(f, Number(e.target.value))}
                                className="w-28 h-9 px-3 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-800 tabular-nums text-right"
                              />
                              <span className="w-10 text-gray-400 dark:text-gray-300">{f.unit ?? ""}</span>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={reset}>
                Reset to defaults
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default QmkSettingsEditor;
