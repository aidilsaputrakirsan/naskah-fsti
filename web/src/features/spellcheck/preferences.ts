// Naskah FSTI: spell-check preferences and the personal word list, kept in
// this browser (localStorage) and shared live between open tabs.

import { useCallback, useSyncExternalStore } from "react";
import type { SpellLanguage } from "./protocol";

export type SpellLanguageChoice = "id+en" | "id" | "en";

export type SpellPreferences = {
  enabled: boolean;
  languages: SpellLanguageChoice;
  /** Words the user added to their own dictionary. */
  words: string[];
};

export const SPELL_PREFERENCES_KEY = "naskah-fsti.spellcheck";
const DEFAULTS: SpellPreferences = { enabled: true, languages: "id+en", words: [] };
const MAX_WORDS = 5000;

const listeners = new Set<() => void>();
let cached: SpellPreferences | null = null;

function read(): SpellPreferences {
  if (cached) return cached;
  try {
    const raw = window.localStorage.getItem(SPELL_PREFERENCES_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<SpellPreferences>) : {};
    cached = {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : DEFAULTS.enabled,
      languages: parsed.languages === "id" || parsed.languages === "en" ? parsed.languages : "id+en",
      words: Array.isArray(parsed.words) ? parsed.words.filter((word) => typeof word === "string") : []
    };
  } catch {
    cached = { ...DEFAULTS };
  }
  return cached;
}

function write(next: SpellPreferences) {
  cached = next;
  try {
    window.localStorage.setItem(SPELL_PREFERENCES_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep the change for this page only.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SPELL_PREFERENCES_KEY) return;
    cached = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function languagesFor(choice: SpellLanguageChoice): SpellLanguage[] {
  return choice === "id+en" ? ["id", "en"] : [choice];
}

export function updateSpellPreferences(change: Partial<SpellPreferences>) {
  write({ ...read(), ...change });
}

export function addPersonalWord(word: string) {
  const current = read();
  if (current.words.includes(word)) return;
  write({ ...current, words: [...current.words, word].slice(-MAX_WORDS) });
}

export function removePersonalWord(word: string) {
  const current = read();
  write({ ...current, words: current.words.filter((existing) => existing !== word) });
}

export function useSpellPreferences() {
  const preferences = useSyncExternalStore(subscribe, read, () => DEFAULTS);
  const update = useCallback((change: Partial<SpellPreferences>) => updateSpellPreferences(change), []);
  return { preferences, update };
}

/** Test helper: forget the in-memory copy. */
export function resetSpellPreferencesCache() {
  cached = null;
}
