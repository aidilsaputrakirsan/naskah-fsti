// Naskah FSTI: spell-check toolbar button. The popover turns checking on or
// off, picks the dictionary language, and manages the personal word list.

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SpellCheck, X } from "lucide-react";
import type { Extension } from "@codemirror/state";
import type { Translator } from "@/lib/i18n";
import {
  addPersonalWord,
  languagesFor,
  removePersonalWord,
  useSpellPreferences,
  type SpellLanguageChoice
} from "./preferences";
import { sharedSpellService } from "./service";
import { spellcheckExtension } from "./spellcheckExtension";
import { spellModeForPath } from "./tokenize";
import "./spellcheck.css";

export { spellModeForPath } from "./tokenize";

const LANGUAGE_CHOICES: SpellLanguageChoice[] = ["id+en", "id", "en"];

/** The editor extension for `path`, or none when checking is off or the file is not prose. */
export function useSpellcheckExtension(path: string, t: Translator): Extension[] {
  const { preferences } = useSpellPreferences();
  const mode = spellModeForPath(path);
  return useMemo(() => {
    if (!preferences.enabled || !mode) return [];
    return [
      spellcheckExtension({
        mode,
        service: sharedSpellService(languagesFor(preferences.languages)),
        personalWords: preferences.words,
        onAddWord: addPersonalWord,
        labels: {
          loading: t("spell.loading"),
          noSuggestions: t("spell.noSuggestions"),
          addToDictionary: t("spell.addToDictionary"),
          ignore: t("spell.ignore"),
          menu: t("spell.menu")
        }
      })
    ];
  }, [mode, preferences.enabled, preferences.languages, preferences.words, t]);
}

export function SpellcheckButton({ t }: { t: Translator }) {
  const { preferences, update } = useSpellPreferences();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (rect) setPosition({ top: rect.bottom + 6, right: Math.max(8, window.innerWidth - rect.right) });
    };
    place();
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (popoverRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`nf-spell-button${open ? " is-open" : ""}${preferences.enabled ? "" : " is-off"}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={t("spell.hint")}
        onClick={() => setOpen((value) => !value)}
      >
        <SpellCheck size={13} aria-hidden />
        {t("spell.button")}
      </button>
      {open &&
        position &&
        createPortal(
          <div
            ref={popoverRef}
            className="nf-spell-popover"
            role="dialog"
            aria-label={t("spell.title")}
            style={{ top: position.top, right: position.right }}
          >
            <label className="nf-spell-toggle">
              <input
                type="checkbox"
                checked={preferences.enabled}
                onChange={(event) => update({ enabled: event.target.checked })}
              />
              {t("spell.enabled")}
            </label>
            <fieldset className="nf-spell-languages" disabled={!preferences.enabled}>
              <legend>{t("spell.language")}</legend>
              {LANGUAGE_CHOICES.map((choice) => (
                <label key={choice}>
                  <input
                    type="radio"
                    name="nf-spell-language"
                    checked={preferences.languages === choice}
                    onChange={() => update({ languages: choice })}
                  />
                  {t(`spell.language.${choice}`)}
                </label>
              ))}
            </fieldset>
            <div className="nf-spell-words">
              <p className="nf-spell-words-title">
                {t("spell.personal", { count: preferences.words.length })}
              </p>
              {preferences.words.length === 0 ? (
                <p className="nf-spell-hint">{t("spell.personalEmpty")}</p>
              ) : (
                <ul>
                  {[...preferences.words].sort((a, b) => a.localeCompare(b)).map((word) => (
                    <li key={word}>
                      <span>{word}</span>
                      <button
                        type="button"
                        aria-label={t("spell.removeWord", { word })}
                        title={t("spell.removeWord", { word })}
                        onClick={() => removePersonalWord(word)}
                      >
                        <X size={12} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="nf-spell-hint">{t("spell.howTo")}</p>
          </div>,
          document.body
        )}
    </>
  );
}
