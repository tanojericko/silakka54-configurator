/* Silakka54 Configurator -- Key Tester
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

/* Shows every switch as it is pressed, on both halves, straight from the
 * keyboard's matrix: for checking switches, solder joints and the TRRS link.
 * Vial only reports switches once unlocked, so the page unlocks first and
 * locks the keyboard again when it is left. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Styled from "styled-components";
import log from "electron-log/renderer";
import { PageHeader } from "@Renderer/modules/PageHeader";
import { keyboardCanvasStyles } from "@Renderer/modules/KeyboardCanvas/keyboardCanvasStyles";
import { Button } from "@Renderer/components/atoms/Button";
import Heading from "@Renderer/components/atoms/Heading";
import { useDevice } from "@Renderer/DeviceContext";
import { KeymapDB } from "../../api/keymap";
import { parseKeymapRaw } from "../../api/parsers/keymap";
import ViaKeyboard, { VIAL_UNLOCK_COUNTER_MAX } from "../../api/via/ViaKeyboard";
import { KEYS, gridOfMatrix } from "../../api/hardware-silakka54/layout";

/* The same key styling the Layout Editor gives the board */
const BoardStyles = Styled.div`
  ${keyboardCanvasStyles}
`;

type Phase = "checking" | "locked" | "unlocking" | "ready" | "error";

/* Key colours, as palette entries: the board drawing tints each key with its colour */
const PALETTE = [
  { rgb: "rgb(0, 0, 0)" }, // not tested yet
  { rgb: "rgb(0, 206, 160)" }, // tested
  { rgb: "rgb(254, 0, 124)" }, // held now
  { rgb: "rgb(107, 20, 249)" }, // hold to unlock
];
const UNTESTED = 0;
const TESTED = 1;
const HELD = 2;
const UNLOCK_KEY = 3;

const MATRIX_POLL_MS = 25;
/* Vial counts a tick only when more than 100 ms passed since the last one */
const UNLOCK_POLL_MS = 150;

const KeyTester = () => {
  const { state } = useDevice();
  const device = state.currentDevice;
  const via = device?.port as ViaKeyboard | undefined;
  const Board = device?.device?.components?.keymap as React.FC<any> | undefined;

  const [phase, setPhase] = useState<Phase>("checking");
  const [unlockKeys, setUnlockKeys] = useState<number[]>([]);
  const [unlockLeft, setUnlockLeft] = useState(VIAL_UNLOCK_COUNTER_MAX);
  const [held, setHeld] = useState<Set<number>>(new Set());
  const [tested, setTested] = useState<Set<number>>(new Set());
  const [lastKey, setLastKey] = useState<number | null>(null);
  const [labels, setLabels] = useState<unknown[]>([]);
  const active = useRef(true);
  const unlockedHere = useRef(false);

  // Key labels: what each key does on layer 1
  useEffect(() => {
    const load = async () => {
      if (!device) return;
      const raw = (await device.command("keymap.custom")) as string;
      const size = device.device.keyboard.rows * device.device.keyboard.columns;
      const db = new KeymapDB();
      setLabels((parseKeymapRaw(raw ?? "", size)[0] ?? []).map((k: number) => db.parse(k)));
    };
    load().catch(e => log.warn("Key tester: no labels", e));
  }, [device]);

  // Locked or not, and which keys unlock it
  useEffect(() => {
    active.current = true;
    const check = async () => {
      if (!via) return;
      try {
        const status = await via.unlockStatus();
        setUnlockKeys(status.keys.map(([r, c]) => gridOfMatrix(r, c)).filter(i => i >= 0));
        if (status.unlocked) setPhase("ready");
        else setPhase(status.inProgress ? "unlocking" : "locked");
      } catch (e) {
        log.warn("Key tester: unlock status failed", e);
        setPhase("error");
      }
    };
    check();
    return () => {
      active.current = false;
      // Nothing may read the keys once this page is left
      if (unlockedHere.current) via?.lock().catch((): undefined => undefined);
    };
  }, [via]);

  // Unlocking: the keyboard counts while both keys are held
  useEffect(() => {
    if (phase !== "unlocking" || !via) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const p = await via.unlockPoll();
        if (!active.current) return;
        setUnlockLeft(p.counter);
        if (p.unlocked) {
          unlockedHere.current = true;
          setPhase("ready");
          return;
        }
      } catch (e) {
        log.warn("Key tester: unlock poll failed", e);
      }
      timer = setTimeout(poll, UNLOCK_POLL_MS);
    };
    poll();
    return () => clearTimeout(timer);
  }, [phase, via]);

  // Testing: read the matrix over and over
  useEffect(() => {
    if (phase !== "ready" || !via) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const matrix = await via.readMatrix();
        if (!active.current) return;
        const now = new Set<number>();
        matrix.forEach((row, r) =>
          row.forEach((down, c) => {
            const i = gridOfMatrix(r, c);
            if (down && i >= 0) now.add(i);
          }),
        );
        setHeld(prev => {
          const fresh = [...now].filter(i => !prev.has(i));
          if (fresh.length > 0) setLastKey(fresh[fresh.length - 1]);
          return now.size === prev.size && fresh.length === 0 ? prev : now;
        });
        if (now.size > 0) setTested(prev => ([...now].every(i => prev.has(i)) ? prev : new Set([...prev, ...now])));
      } catch (e) {
        log.warn("Key tester: matrix read failed", e);
      }
      timer = setTimeout(poll, MATRIX_POLL_MS);
    };
    poll();
    return () => clearTimeout(timer);
  }, [phase, via]);

  const startUnlock = useCallback(async () => {
    if (!via) return;
    await via.unlockStart();
    setUnlockLeft(VIAL_UNLOCK_COUNTER_MAX);
    setPhase("unlocking");
  }, [via]);

  const colormap = useMemo(() => {
    const map = Array(KEYS.length).fill(UNTESTED);
    KEYS.forEach(k => {
      if (phase === "locked" || phase === "unlocking") {
        if (unlockKeys.includes(k.index)) map[k.led] = UNLOCK_KEY;
      } else if (held.has(k.index)) map[k.led] = HELD;
      else if (tested.has(k.index)) map[k.led] = TESTED;
    });
    return map;
  }, [phase, unlockKeys, held, tested]);

  const nameOf = (i: number) => {
    const l = labels[i] as { label?: unknown } | undefined;
    return typeof l?.label === "string" && l.label !== "" ? l.label : `key ${i}`;
  };
  const unlockNames = unlockKeys.map(nameOf).join(" and ");
  const progress = Math.round(((VIAL_UNLOCK_COUNTER_MAX - unlockLeft) / VIAL_UNLOCK_COUNTER_MAX) * 100);
  const resetButton = (
    <Button variant="outline" size="sm" onClick={() => setTested(new Set())} disabled={phase !== "ready"}>
      Reset
    </Button>
  );

  return (
    <div className="px-3 h-full">
      <PageHeader text="Key Tester" contentSelector={false} showSaving={false} primaryButton={resetButton} />
      <div className="max-w-5xl mx-auto pt-6 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4 min-h-[72px]">
          {phase === "checking" && (
            <p className="text-base font-semibold text-gray-400 dark:text-gray-200 m-0">Checking the keyboard…</p>
          )}
          {phase === "error" && (
            <p className="text-base font-semibold text-gray-400 dark:text-gray-200 m-0">
              The keyboard did not answer. Unplug it, plug it back in and connect again.
            </p>
          )}
          {phase === "locked" && (
            <>
              <div className="max-w-xl">
                <Heading headingLevel={3} renderAs="h3" className="text-lg mb-1">
                  Unlock the keyboard first
                </Heading>
                <p className="text-sm font-medium text-gray-400 dark:text-gray-200 m-0">
                  Vial only shares which keys are pressed once unlocked, so nothing can read your typing by accident. Click Start,
                  then hold <strong>{unlockNames || "the highlighted keys"}</strong> together for about 8 seconds. The keyboard
                  locks again when you leave this page.
                </p>
              </div>
              <Button variant="primary" size="md" onClick={startUnlock}>
                Start
              </Button>
            </>
          )}
          {phase === "unlocking" && (
            <div className="w-full">
              <Heading headingLevel={3} renderAs="h3" className="text-lg mb-1">
                Hold {unlockNames || "the highlighted keys"}…
              </Heading>
              <p className="text-sm font-medium text-gray-400 dark:text-gray-200 mb-2">
                Keep both held until the bar is full. Letting go starts the count again. Until it finishes the keyboard ignores
                everything else; unplugging it cancels.
              </p>
              <div
                className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label="Unlock progress"
              >
                <div className="h-full bg-purple-300 transition-[width] duration-150" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
          {phase === "ready" && (
            <>
              <div>
                <Heading headingLevel={3} renderAs="h3" className="text-lg mb-1">
                  Press every key
                </Heading>
                <p className="text-sm font-medium text-gray-400 dark:text-gray-200 m-0">
                  Keys light up pink while held and turn green once they worked. A key that never turns green may have a loose
                  switch or solder joint; if a whole half stays grey, check the TRRS cable.
                </p>
              </div>
              <div className="text-right" aria-live="polite">
                <p className="text-2xl font-semibold m-0 tabular-nums">
                  {tested.size} / {KEYS.length}
                </p>
                <p className="text-sm font-medium text-gray-400 dark:text-gray-200 m-0">
                  {lastKey !== null ? `Last: ${nameOf(lastKey)}` : "tested"}
                </p>
              </div>
            </>
          )}
        </div>
        {Board && (
          <BoardStyles>
            <Board
              keymap={labels}
              colormap={colormap}
              palette={PALETTE}
              selectedKey={-1}
              index={0}
              darkMode={document.documentElement.classList.contains("dark")}
              onKeySelect={(): undefined => undefined}
              className="layer raiseKeyboard w-full h-auto keyTesterBoard"
            />
          </BoardStyles>
        )}
      </div>
    </div>
  );
};

export default KeyTester;
