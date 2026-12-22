// Naskah FSTI: whether LaTeX files open in the Visual mode, kept in this
// browser and shared live between open tabs. The Code mode is the default.

import { useCallback, useSyncExternalStore } from "react";

export const VISUAL_MODE_KEY = "naskah-fsti.editor.visual";

const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return window.localStorage.getItem(VISUAL_MODE_KEY) === "1";
  } catch {
    return false;
  }
}

let current: boolean | null = null;

function snapshot() {
  current ??= read();
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== VISUAL_MODE_KEY) return;
    current = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setVisualMode(enabled: boolean) {
  current = enabled;
  try {
    window.localStorage.setItem(VISUAL_MODE_KEY, enabled ? "1" : "0");
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
  for (const listener of listeners) listener();
}

/** For tests. */
export function resetVisualModeCache() {
  current = null;
}

export function useVisualMode(): [boolean, (enabled: boolean) => void] {
  const enabled = useSyncExternalStore(subscribe, snapshot, () => false);
  return [enabled, useCallback((value: boolean) => setVisualMode(value), [])];
}
