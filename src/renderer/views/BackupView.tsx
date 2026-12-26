/* Silakka54 Configurator -- backup and restore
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

/* Saves everything on the keyboard to a .vil file (Vial's format, so it opens
 * in Vial too) and restores one, writing only what differs. */
import React, { useEffect, useRef, useState } from "react";
import log from "electron-log/renderer";
import { toast } from "react-toastify";
import { PageHeader } from "@Renderer/modules/PageHeader";
import { Button } from "@Renderer/components/atoms/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@Renderer/components/atoms/Card";
import ToastMessage from "@Renderer/components/atoms/ToastMessage";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@Renderer/components/atoms/AlertDialog";
import Store from "@Renderer/utils/Store";
import { Neuron } from "@Renderer/types/neurons";
import { useVialUnlock, useUnlockKeyNames, UnlockPanel } from "../modules/VialUnlock";
import { useVia } from "../modules/ViaPage";
import { Backup, fromVil, toVil } from "../../api/via/vil";
import { backupChangesMacros, readBackup, resetEverything, restoreBackup } from "../../api/via/backup";
import { encodeMacro } from "../../api/via/macros";

const store = Store.getStore();

const layerNamesOf = (chipId: string | undefined): string[] => {
  const neuron = ((store.get("neurons") as Neuron[]) ?? []).find(n => n.id === chipId);
  return neuron?.layers?.map(l => l.name ?? "") ?? [];
};

const saveLayerNames = (chipId: string | undefined, names: string[]) => {
  const neurons = (store.get("neurons") as Neuron[]) ?? [];
  const i = neurons.findIndex(n => n.id === chipId);
  if (i < 0 || names.length === 0) return;
  neurons[i].layers = names.map((name, id) => ({ id, name }));
  store.set("neurons", neurons);
};

const download = (text: string, filename: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const describe = (b: Backup) => {
  const keys = b.layout.reduce((n, layer) => n + layer.flat().filter(c => c > 1).length, 0);
  return [
    `${count(b.layout.length, "layer", "layers")}, ${count(keys, "key", "keys")} set`,
    count(b.macros.filter(m => encodeMacro(m).length > 0).length, "macro", "macros"),
    count(b.tapDance.filter(t => t.onTap || t.onHold || t.onDoubleTap || t.onTapHold).length, "tap dance", "tap dances"),
    count(b.combos.filter(c => c.output !== 0).length, "combo", "combos"),
    count(Object.keys(b.settings).length, "QMK setting", "QMK settings"),
  ];
};

type Pending = { backup: Backup; name: string; macrosDiffer: boolean };

const BackupView = () => {
  const { device, via } = useVia();
  const [busy, setBusy] = useState<"" | "export" | "restore" | "reset">("");
  const [resetOpen, setResetOpen] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState("");
  const [wantMacros, setWantMacros] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const unlock = useVialUnlock(via);
  const unlockNames = useUnlockKeyNames(via, unlock.keys);

  const exportBackup = async () => {
    if (!via) return;
    setBusy("export");
    try {
      const backup = await readBackup(via, layerNamesOf(device?.device?.chipId));
      // local date, as the person sees it (toISOString would give UTC)
      const now = new Date();
      const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, "0")).join("-");
      download(toVil(backup), `silakka54-${date}.vil`);
    } catch (e) {
      log.warn("Backup failed", e);
      toast.error(<ToastMessage title="Backup failed" content={(e as Error).message} />, { icon: "" });
    } finally {
      setBusy("");
    }
  };

  const openFile = async (file: File) => {
    setError("");
    setPending(null);
    try {
      const backup = fromVil(await file.text());
      const macrosDiffer = via ? await backupChangesMacros(via, backup) : false;
      setPending({ backup, name: file.name, macrosDiffer });
      setWantMacros(false);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const restore = async (withMacros: boolean) => {
    if (!via || !pending) return;
    setBusy("restore");
    try {
      const s = await restoreBackup(via, pending.backup, withMacros);
      device?.forgetCache();
      if (pending.backup.layerNames) saveLayerNames(device?.device?.chipId, pending.backup.layerNames);
      const parts = [
        `${s.keys} keys`,
        s.macros ? "macros" : "",
        s.tapDance ? `${s.tapDance} tap dances` : "",
        s.combos ? `${s.combos} combos` : "",
        s.settings ? `${s.settings} settings` : "",
      ].filter(Boolean);
      toast.success(<ToastMessage title="Backup restored" content={`Changed: ${parts.join(", ")}.`} />, {
        autoClose: 4000,
        icon: "",
      });
      setPending(null);
      setWantMacros(false);
    } catch (e) {
      log.warn("Restore failed", e);
      toast.error(<ToastMessage title="Restore failed" content={(e as Error).message} />, { icon: "" });
    } finally {
      setBusy("");
    }
  };

  const reset = async () => {
    if (!via) return;
    setResetOpen(false);
    setBusy("reset");
    try {
      await resetEverything(via);
      device?.forgetCache();
      toast.success(<ToastMessage title="Keyboard reset" content="Everything is back to how the firmware ships." />, {
        autoClose: 4000,
        icon: "",
      });
    } catch (e) {
      log.warn("Reset failed", e);
      toast.error(<ToastMessage title="Reset failed" content={(e as Error).message} />, { icon: "" });
    } finally {
      setBusy("");
    }
  };

  // Restoring with macros waits for the unlock
  useEffect(() => {
    if (wantMacros && unlock.phase === "unlocked" && busy === "") restore(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantMacros, unlock.phase]);

  return (
    <div className="px-3 h-full">
      <PageHeader text="Backup" contentSelector={false} showSaving={false} />
      <div className="max-w-3xl mx-auto pt-6 pb-10 flex flex-col gap-4">
        <Card variant="default">
          <CardHeader>
            <CardTitle variant="default">Save a backup</CardTitle>
            <CardDescription className="mt-1">
              Downloads every layer, macro, tap dance, combo and QMK setting as a .vil file. Vial opens it too.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="primary" size="md" onClick={exportBackup} disabled={busy !== "" || !via}>
              {busy === "export" ? "Reading the keyboard…" : "Download backup"}
            </Button>
          </CardContent>
        </Card>

        <Card variant="default">
          <CardHeader>
            <CardTitle variant="default">Restore a backup</CardTitle>
            <CardDescription className="mt-1">
              Opens a .vil file, from here or from Vial, and writes it to the keyboard. Only what differs is written.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <input
              ref={fileInput}
              type="file"
              accept=".vil,.json,application/json"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) openFile(f);
                e.target.value = "";
              }}
            />
            <Button variant="outline" size="md" onClick={() => fileInput.current?.click()} disabled={busy !== "" || !via}>
              Choose a file…
            </Button>
            {error && (
              <p className="text-sm text-red-200 font-semibold mt-3 mb-0" role="alert">
                {error}
              </p>
            )}
            {pending && (
              <div className="mt-4 p-4 rounded-[6px] bg-white/60 dark:bg-gray-700/50">
                <p className="text-sm font-semibold m-0">{pending.name}</p>
                <ul className="text-sm text-gray-400 dark:text-gray-200 mt-1 mb-3 pl-5 list-disc">
                  {describe(pending.backup).map(line => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                {pending.macrosDiffer && !wantMacros && (
                  <p className="text-sm m-0 mb-3">
                    The file’s macros differ from the keyboard’s. Vial only changes macros once unlocked: restore with macros to
                    unlock it first, or restore everything else and keep the keyboard’s macros.
                  </p>
                )}
                {wantMacros && unlock.phase !== "unlocked" && (
                  <div className="mb-3">
                    <UnlockPanel
                      unlock={unlock}
                      reason="Vial only changes macros once unlocked. The restore continues as soon as it is."
                      keyNames={unlockNames}
                    />
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {pending.macrosDiffer ? (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setWantMacros(true)}
                        disabled={busy !== "" || wantMacros}
                      >
                        Restore with macros
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => restore(false)} disabled={busy !== ""}>
                        Restore without macros
                      </Button>
                    </>
                  ) : (
                    <Button variant="primary" size="sm" onClick={() => restore(false)} disabled={busy !== ""}>
                      {busy === "restore" ? "Restoring…" : "Restore to keyboard"}
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => setPending(null)} disabled={busy !== ""}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card variant="default">
          <CardHeader>
            <CardTitle variant="default">Reset everything</CardTitle>
            <CardDescription className="mt-1">
              Puts the whole keyboard back to how the firmware ships: the default keymap, no macros, tap dances or combos, and
              default QMK settings. Use it to start over after a setup that went wrong. To reset only the keys, use Reset keymap
              to default in the Layout Editor&apos;s layer menu instead.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="md" onClick={() => setResetOpen(true)} disabled={busy !== "" || !via}>
              {busy === "reset" ? "Resetting…" : "Reset everything…"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset the whole keyboard?</AlertDialogTitle>
            <AlertDialogDescription>
              Your keymap, macros, tap dances, combos and QMK settings will be replaced by the firmware&apos;s defaults. This
              can&apos;t be undone, except from a backup.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="pt-1">
            <Button variant="outline" size="sm" onClick={exportBackup} disabled={busy !== ""}>
              {busy === "export" ? "Reading the keyboard…" : "Download a backup first"}
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel buttonVariant="outline">Cancel</AlertDialogCancel>
            <AlertDialogAction buttonVariant="destructive" onClick={reset}>
              Reset everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BackupView;
