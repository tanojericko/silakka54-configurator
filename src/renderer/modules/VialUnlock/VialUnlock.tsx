/* Vial's physical unlock: some requests (reading the switch matrix, saving
 * macros) are only answered once someone holds the unlock keys on the
 * keyboard. Shared by the Key Tester and the Macro editor. */
import React, { useCallback, useEffect, useRef, useState } from "react";
import log from "electron-log/renderer";
import { Button } from "@Renderer/components/atoms/Button";
import Heading from "@Renderer/components/atoms/Heading";
import ViaKeyboard, { VIAL_UNLOCK_COUNTER_MAX } from "../../../api/via/ViaKeyboard";
import { gridOfMatrix } from "../../../api/hardware-silakka54/layout";
import { keycodeLabel } from "../../../api/via/qmkNames";

export type UnlockPhase = "checking" | "locked" | "unlocking" | "unlocked" | "error";

/* Vial counts a tick only when more than 100 ms passed since the last one */
const UNLOCK_POLL_MS = 150;

export type VialUnlock = {
  phase: UnlockPhase;
  /* grid indices of the keys to hold */
  keys: number[];
  /* 0-100 while unlocking */
  progress: number;
  start: () => Promise<void>;
};

/**
 * Unlock state of a keyboard. With `lockOnLeave`, a keyboard unlocked here is locked again when the
 * component goes away, so nothing can read keys or change macros afterwards.
 */
export const useVialUnlock = (via: ViaKeyboard | undefined, lockOnLeave = true): VialUnlock => {
  const [phase, setPhase] = useState<UnlockPhase>("checking");
  const [keys, setKeys] = useState<number[]>([]);
  const [left, setLeft] = useState(VIAL_UNLOCK_COUNTER_MAX);
  const active = useRef(true);
  const unlockedHere = useRef(false);

  useEffect(() => {
    active.current = true;
    const check = async () => {
      if (!via) return;
      try {
        const status = await via.unlockStatus();
        if (!active.current) return;
        setKeys(status.keys.map(([r, c]) => gridOfMatrix(r, c)).filter(i => i >= 0));
        if (status.unlocked) setPhase("unlocked");
        else setPhase(status.inProgress ? "unlocking" : "locked");
      } catch (e) {
        log.warn("Vial unlock status failed", e);
        setPhase("error");
      }
    };
    check();
    return () => {
      active.current = false;
      if (lockOnLeave && unlockedHere.current) via?.lock().catch((): undefined => undefined);
    };
  }, [via, lockOnLeave]);

  useEffect(() => {
    if (phase !== "unlocking" || !via) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const p = await via.unlockPoll();
        if (!active.current) return;
        setLeft(p.counter);
        if (p.unlocked) {
          unlockedHere.current = true;
          setPhase("unlocked");
          return;
        }
      } catch (e) {
        log.warn("Vial unlock poll failed", e);
      }
      timer = setTimeout(poll, UNLOCK_POLL_MS);
    };
    poll();
    return () => clearTimeout(timer);
  }, [phase, via]);

  const start = useCallback(async () => {
    if (!via) return;
    await via.unlockStart();
    setLeft(VIAL_UNLOCK_COUNTER_MAX);
    setPhase("unlocking");
  }, [via]);

  const progress = Math.round(((VIAL_UNLOCK_COUNTER_MAX - left) / VIAL_UNLOCK_COUNTER_MAX) * 100);
  return { phase, keys, progress, start };
};

/** "Esc and 1": the unlock keys, named after what they do on layer 1. */
export const useUnlockKeyNames = (via: ViaKeyboard | undefined, keys: number[]): string => {
  const [names, setNames] = useState("");
  useEffect(() => {
    if (!via || keys.length === 0) return;
    via
      .getQmkKeymap()
      .then(qmk => {
        const named = keys.map(i => {
          const pos = via.layout.gridToMatrix[i];
          return pos ? keycodeLabel(qmk[0][pos[0]][pos[1]]) : `key ${i}`;
        });
        setNames(named.join(" and "));
      })
      .catch((): undefined => undefined);
  }, [via, keys]);
  return names;
};

type UnlockPanelProps = {
  unlock: VialUnlock;
  /* why the keyboard needs unlocking, one sentence */
  reason: string;
  /* names of the keys to hold, e.g. "ESC and 1" */
  keyNames: string;
};

/** Explains the unlock and runs it: Start, then a progress bar while the keys are held. */
export const UnlockPanel = ({ unlock, reason, keyNames }: UnlockPanelProps) => {
  const keys = keyNames || "the highlighted keys";
  if (unlock.phase === "checking") {
    return <p className="text-base font-semibold text-gray-400 dark:text-gray-200 m-0">Checking the keyboard…</p>;
  }
  if (unlock.phase === "error") {
    return (
      <p className="text-base font-semibold text-gray-400 dark:text-gray-200 m-0">
        The keyboard did not answer. Unplug it, plug it back in and connect again.
      </p>
    );
  }
  if (unlock.phase === "locked") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 w-full">
        <div className="max-w-xl">
          <Heading headingLevel={3} renderAs="h3" className="text-lg mb-1">
            Unlock the keyboard first
          </Heading>
          <p className="text-sm font-medium text-gray-400 dark:text-gray-200 m-0">
            {reason} Click Start, then hold <strong>{keys}</strong> together for about 8 seconds. The keyboard locks again when
            you leave this page.
          </p>
        </div>
        <Button variant="primary" size="md" onClick={unlock.start}>
          Start
        </Button>
      </div>
    );
  }
  if (unlock.phase === "unlocking") {
    return (
      <div className="w-full">
        <Heading headingLevel={3} renderAs="h3" className="text-lg mb-1">
          Hold {keys}…
        </Heading>
        <p className="text-sm font-medium text-gray-400 dark:text-gray-200 mb-2">
          Keep them held until the bar is full. Letting go starts the count again. Until it finishes the keyboard ignores
          everything else; unplugging it cancels.
        </p>
        <div
          className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={unlock.progress}
          aria-label="Unlock progress"
        >
          <div className="h-full bg-purple-300 transition-[width] duration-150" style={{ width: `${unlock.progress}%` }} />
        </div>
      </div>
    );
  }
  return null;
};
