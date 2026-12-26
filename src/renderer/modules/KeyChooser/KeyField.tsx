/* eslint-disable no-bitwise */
/* A key slot: shows the key it holds, and opens a chooser to change it.
 * Three ways to pick: press it on the keyboard, find it in the lists, or type
 * any QMK keycode (KC_A, LT1(KC_SPACE), 0x7C00 ...). */
import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@Renderer/components/atoms/Button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@Renderer/components/atoms/Dialog";
import { KEY_GROUPS, keycodeLabel, keycodeName, keycodeOfEvent, parseKeycode } from "../../../api/via/qmkNames";

export type KeyGroup = { name: string; codes: number[] };

type KeyFieldProps = {
  value: number;
  onChange: (code: number) => void;
  /* what the slot is for, e.g. "On tap" */
  label: string;
  /* lists shown before the standard ones, e.g. this keyboard's macros */
  extraGroups?: KeyGroup[];
  /* modifiers are not allowed on the key (combo inputs, tap keys of tap-hold) */
  plainOnly?: boolean;
  className?: string;
};

const MOD_BITS = { ctrl: 0x01, shift: 0x02, alt: 0x04, meta: 0x08 } as const;
const MODIFIER_CODES = new Set([0xe0, 0xe1, 0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7]);

export const KeyField = ({ value, onChange, label, extraGroups = [], plainOnly = false, className = "" }: KeyFieldProps) => {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [search, setSearch] = useState("");
  const [typed, setTyped] = useState("");
  const [typedError, setTypedError] = useState("");

  const pick = (code: number) => {
    onChange(plainOnly ? code & 0xff : code);
    setOpen(false);
  };

  // "Press a key": the next key pressed on any keyboard, with the modifiers held
  useEffect(() => {
    if (!listening) return undefined;
    let modOnly: number | undefined;
    const down = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const base = keycodeOfEvent(e);
      if (base === undefined) return;
      if (MODIFIER_CODES.has(base)) {
        modOnly = base; // a modifier on its own counts when it is released alone
        return;
      }
      let mods = 0;
      if (!plainOnly) {
        if (e.ctrlKey) mods |= MOD_BITS.ctrl;
        if (e.shiftKey) mods |= MOD_BITS.shift;
        if (e.altKey) mods |= MOD_BITS.alt;
        if (e.metaKey) mods |= MOD_BITS.meta;
      }
      modOnly = undefined;
      setListening(false);
      pick((mods << 8) | base);
    };
    const up = (e: KeyboardEvent) => {
      if (modOnly !== undefined && keycodeOfEvent(e) === modOnly) {
        setListening(false);
        pick(modOnly);
      }
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, plainOnly]);

  const groups = useMemo(() => {
    const all = [...extraGroups, ...KEY_GROUPS];
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all
      .map(g => ({
        ...g,
        codes: g.codes.filter(c => keycodeLabel(c).toLowerCase().includes(q) || keycodeName(c).toLowerCase().includes(q)),
      }))
      .filter(g => g.codes.length > 0);
  }, [extraGroups, search]);

  const applyTyped = () => {
    try {
      pick(parseKeycode(typed));
      setTyped("");
      setTypedError("");
    } catch (e) {
      setTypedError((e as Error).message);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSearch("");
          setTypedError("");
        }}
        className={`group flex flex-col items-start justify-center min-w-[92px] h-[56px] px-3 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white/70 dark:bg-gray-700/60 hover:border-purple-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-300 text-left transition-colors ${className}`}
        aria-label={`${label}: ${keycodeLabel(value)}. Change`}
      >
        <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-300">{label}</span>
        <span className="text-sm font-semibold text-gray-600 dark:text-gray-25 truncate max-w-[140px]">
          {keycodeLabel(value)}
        </span>
      </button>
      <Dialog
        open={open}
        onOpenChange={o => {
          setOpen(o);
          if (!o) setListening(false);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>
              Now: <strong>{keycodeLabel(value)}</strong> <span className="text-gray-400">({keycodeName(value)})</span>
            </DialogDescription>
          </DialogHeader>
          <div className="px-6 pb-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant={listening ? "primary" : "outline"} size="sm" onClick={() => setListening(l => !l)}>
                {listening ? "Press a key now…" : "Press a key"}
              </Button>
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search keys"
                aria-label="Search keys"
                className="flex-1 min-w-[180px] h-9 px-3 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm"
              />
            </div>
            <div className="max-h-[46vh] overflow-y-auto pr-1 flex flex-col gap-3">
              {groups.map(g => (
                <section key={g.name}>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-300 mb-1">
                    {g.name}
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {g.codes.map(code => (
                      <Button
                        key={code}
                        variant="config"
                        size="sm"
                        className="min-w-[52px] h-9 text-ssm"
                        selected={code === value}
                        onClick={() => pick(code)}
                        title={keycodeName(code)}
                      >
                        {keycodeLabel(code)}
                      </Button>
                    ))}
                  </div>
                </section>
              ))}
              {groups.length === 0 && <p className="text-sm text-gray-400 m-0">No key matches “{search}”.</p>}
            </div>
            <div>
              <span
                id="typedKeycodeLabel"
                className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-300"
              >
                Any QMK keycode
              </span>
              <div className="flex gap-2 mt-1">
                <input
                  id="typedKeycode"
                  aria-labelledby="typedKeycodeLabel"
                  value={typed}
                  onChange={e => {
                    setTyped(e.target.value);
                    setTypedError("");
                  }}
                  onKeyDown={e => e.key === "Enter" && applyTyped()}
                  placeholder="e.g. LT1(KC_SPACE), LCTL(KC_C), KC_MPLY"
                  className="flex-1 h-9 px-3 rounded-[6px] border border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm font-mono"
                  aria-invalid={typedError !== ""}
                  aria-describedby={typedError ? "typedKeycodeError" : undefined}
                />
                <Button variant="secondary" size="sm" onClick={applyTyped} disabled={typed.trim() === ""}>
                  Use
                </Button>
              </div>
              {typedError && (
                <p id="typedKeycodeError" className="text-sm text-red-200 mt-1 mb-0">
                  {typedError}
                </p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default KeyField;
