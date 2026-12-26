/* A page of numbered Vial entries (tap dances, combos): loads them all, edits
 * them in place, saves the ones that changed. */
import React, { useCallback, useEffect, useState } from "react";
import log from "electron-log/renderer";
import { toast } from "react-toastify";
import { PageHeader } from "@Renderer/modules/PageHeader";
import ToastMessage from "@Renderer/components/atoms/ToastMessage";
import LogoLoader from "@Renderer/components/atoms/loader/LogoLoader";
import { EditPageProps, useUnsaved } from ".";

type EntryListEditorProps<T> = EditPageProps & {
  title: string;
  /* what this page edits, for messages: "tap dances" */
  plural: string;
  intro: React.ReactNode;
  count: () => Promise<number>;
  read: (i: number) => Promise<T>;
  write: (i: number, entry: T) => Promise<void>;
  isEmpty: (entry: T) => boolean;
  renderEntry: (entry: T, i: number, change: (next: T) => void) => React.ReactNode;
  entryName: (i: number) => string;
};

export function EntryListEditor<T>(props: EntryListEditorProps<T>) {
  const { title, plural, intro, count, read, write, isEmpty, renderEntry, entryName, saveButtonRef, discardChangesButtonRef } =
    props;
  const [loaded, setLoaded] = useState<T[] | null>(null);
  const [entries, setEntries] = useState<T[]>([]);
  const [saving, setSaving] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    const n = await count();
    const list: T[] = [];
    for (let i = 0; i < n; i += 1) list.push(await read(i)); // eslint-disable-line no-await-in-loop
    setLoaded(list);
    setEntries(list);
  }, [count, read]);

  useEffect(() => {
    load().catch(e => {
      log.warn(`${title}: read failed`, e);
      setLoaded([]);
    });
  }, [load, title]);

  const changed = loaded ? entries.map((e, i) => JSON.stringify(e) !== JSON.stringify(loaded[i])) : [];
  const dirty = changed.some(Boolean);
  useUnsaved(dirty, props);

  const save = async () => {
    setSaving(true);
    try {
      for (let i = 0; i < entries.length; i += 1) if (changed[i]) await write(i, entries[i]); // eslint-disable-line no-await-in-loop
      await load();
      toast.success(<ToastMessage title={`${title} saved`} content="They are stored on the keyboard." />, {
        autoClose: 2000,
        icon: "",
      });
    } catch (e) {
      toast.error(<ToastMessage title={`${title} not saved`} content={(e as Error).message} />, { icon: "" });
    } finally {
      setSaving(false);
    }
  };

  if (loaded === null) return <LogoLoader centered />;

  // Used entries, plus the first free one; the rest on request
  const firstFree = entries.findIndex(isEmpty);
  const visible = entries.map((e, i) => ({ e, i })).filter(({ e, i }) => showAll || !isEmpty(e) || i === firstFree || changed[i]);

  return (
    <div className="px-3 h-full">
      <PageHeader
        text={title}
        contentSelector={false}
        showSaving
        saveContext={save}
        destroyContext={() => setEntries(loaded)}
        inContext={dirty}
        isSaving={saving}
        saveButtonRef={saveButtonRef}
        discardChangesButtonRef={discardChangesButtonRef}
      />
      <div className="max-w-6xl mx-auto pt-6 pb-10">
        {entries.length === 0 ? (
          <p className="text-base font-semibold text-gray-400 dark:text-gray-200">This keyboard’s firmware has no {plural}.</p>
        ) : (
          <>
            <div className="text-sm text-gray-400 dark:text-gray-200 mb-5 max-w-3xl">{intro}</div>
            <ol className="list-none p-0 m-0 flex flex-col gap-3">
              {visible.map(({ e, i }) => (
                <li key={i} className="flex flex-wrap items-center gap-3 p-4 rounded-regular bg-white/70 dark:bg-gray-700/50">
                  <span className="min-w-16 whitespace-nowrap text-sm font-semibold">{entryName(i)}</span>
                  {renderEntry(e, i, next => setEntries(all => all.map((x, j) => (j === i ? next : x))))}
                  {changed[i] && <span className="ml-auto text-xs font-semibold text-purple-200">Not saved</span>}
                </li>
              ))}
            </ol>
            <p className="text-xs text-gray-400 dark:text-gray-300 mt-3">
              {entries.filter(e => !isEmpty(e)).length} of {entries.length} in use.{" "}
              {!showAll && entries.length > visible.length && (
                <button type="button" className="underline font-semibold" onClick={() => setShowAll(true)}>
                  Show all {entries.length}
                </button>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default EntryListEditor;
