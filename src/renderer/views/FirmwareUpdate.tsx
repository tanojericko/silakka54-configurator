/* Silakka54 Configurator -- firmware update guide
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

/* How to put new firmware on each half. A browser can't write firmware itself: each RP2040 Zero
 * restarts as a USB drive (RPI-RP2) and takes a .uf2 file copied onto it. With a keyboard
 * connected, this page can also restart the half on USB into that mode. */
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@Renderer/modules/PageHeader";
import { Button } from "@Renderer/components/atoms/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@Renderer/components/atoms/Card";
import { useVialUnlock, useUnlockKeyNames, UnlockPanel } from "../modules/VialUnlock";
import { useVia } from "../modules/ViaPage";
import type ViaKeyboard from "../../api/via/ViaKeyboard";

const REPO = "https://github.com/Squalius-cephalus/silakka54";

/* Mounted only once asked for: checking the unlock talks to the keyboard */
const RestartPanel = ({ via, onRestarted }: { via: ViaKeyboard; onRestarted: () => void }) => {
  const unlock = useVialUnlock(via);
  const keyNames = useUnlockKeyNames(via, unlock.keys);
  const [busy, setBusy] = useState(false);

  if (unlock.phase !== "unlocked") {
    return (
      <UnlockPanel
        unlock={unlock}
        reason="Vial only restarts into update mode once unlocked, so nothing can do it behind your back."
        keyNames={keyNames}
      />
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="primary"
        size="md"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await via.jumpToBootloader();
          onRestarted();
        }}
      >
        {busy ? "Restarting…" : "Restart into update mode"}
      </Button>
      <span className="text-sm text-gray-400 dark:text-gray-200">
        The keyboard stops typing until it gets new firmware or is replugged.
      </span>
    </div>
  );
};

const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <li className="flex gap-4">
    <span
      className="shrink-0 w-7 h-7 rounded-full inline-flex items-center justify-center text-sm font-bold bg-purple-100/40 dark:bg-gray-500 text-purple-300 dark:text-gray-25"
      aria-hidden="true"
    >
      {n}
    </span>
    <div className="text-sm leading-relaxed pt-[3px]">{children}</div>
  </li>
);

const FirmwareUpdate = ({ connected }: { connected: boolean }) => {
  const { via } = useVia();
  const [asked, setAsked] = useState(false);
  const [restarted, setRestarted] = useState(false);
  // connecting again (after an update) starts over
  useEffect(() => {
    if (connected) setRestarted(false);
  }, [connected]);

  return (
    <div className="px-3 h-full">
      <PageHeader text="Firmware Update" contentSelector={false} showSaving={false} />
      <div className="max-w-3xl mx-auto pt-6 pb-10 flex flex-col gap-4">
        <Card variant="default">
          <CardHeader>
            <CardTitle variant="default">Before you start</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="text-sm leading-relaxed pl-5 m-0 list-disc flex flex-col gap-1">
              <li>
                {connected ? (
                  <>
                    <Link to="/backup" className="font-semibold underline">
                      Download a backup
                    </Link>{" "}
                    first. New firmware can bring a different default keymap.
                  </>
                ) : (
                  "Download a backup first (connect the keyboard, then Backup). New firmware can bring a different default keymap."
                )}
              </li>
              <li>
                Have one <code>.uf2</code> file for each half, such as <code>silakka54_vial_LEFT.uf2</code> and{" "}
                <code>silakka54_vial_RIGHT.uf2</code>: from your own Vial build, or from the{" "}
                <a href={REPO} target="_blank" rel="noreferrer" className="font-semibold underline">
                  Silakka54 repository
                </a>
                .
              </li>
              <li>
                <strong>Never plug in or pull out the TRRS cable while the USB cable is connected.</strong> It can short the
                halves. Unplug USB first.
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card variant="default">
          <CardHeader>
            <CardTitle variant="default">Update each half</CardTitle>
            <CardDescription className="mt-1">
              Each half has its own microcontroller and is updated through its own USB port, one at a time.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="list-none p-0 m-0 flex flex-col gap-4">
              <Step n={1}>Plug the USB cable into the left half.</Step>
              <Step n={2}>
                Put it in update mode, any one of these ways:
                <ul className="pl-5 mt-1 mb-0 list-disc">
                  <li>
                    <strong>Restart into update mode</strong> below, while it is connected here
                  </li>
                  <li>
                    press your <strong>Bootloader</strong> key (Layout Editor, QMK tab)
                  </li>
                  <li>
                    press the <strong>RESET</strong> button on the microcontroller twice, quickly
                  </li>
                  <li>
                    hold the <strong>BOOT</strong> button while plugging in the USB cable
                  </li>
                </ul>
              </Step>
              <Step n={3}>
                A drive named <strong>RPI-RP2</strong> appears on your computer. Copy the left half’s <code>.uf2</code> file onto
                it. The drive disappears and the half restarts by itself when the copy is done.
              </Step>
              <Step n={4}>
                Unplug the USB cable, plug it into the right half, and repeat steps 2 and 3 with the right half’s file.
              </Step>
              <Step n={5}>
                Plug the cable back into your usual half, then <strong>Scan keyboards</strong> in the Keyboard Manager. If keys
                changed, restore your backup.
              </Step>
            </ol>
          </CardContent>
        </Card>

        <Card variant="default">
          <CardHeader>
            <CardTitle variant="default">Restart into update mode</CardTitle>
            <CardDescription className="mt-1">
              Restarts the half the USB cable is in as the RPI-RP2 drive, without pressing any button.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {restarted && (
              <p className="text-sm font-semibold m-0" role="status">
                Restarted. Look for the RPI-RP2 drive and copy the <code>.uf2</code> file onto it (step 3).
              </p>
            )}
            {!restarted && !connected && (
              <p className="text-sm text-gray-400 dark:text-gray-200 m-0">
                Connect the keyboard in the Keyboard Manager to use this, or use one of the other ways in step 2.
              </p>
            )}
            {!restarted && connected && via && !asked && (
              <Button variant="outline" size="md" onClick={() => setAsked(true)}>
                Restart into update mode…
              </Button>
            )}
            {!restarted && connected && via && asked && <RestartPanel via={via} onRestarted={() => setRestarted(true)} />}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FirmwareUpdate;
