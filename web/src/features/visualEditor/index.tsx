// Naskah FSTI: Code/Visual switch for LaTeX files (Visual is Beta).

import type { Translator } from "@/lib/i18n";
import "./visual.css";

export { latexVisual, VISUAL_MAX_LENGTH, type VisualLabels } from "./visualExtension";
export { parseMacros } from "./scan";
export { useVisualMode, setVisualMode, resetVisualModeCache, VISUAL_MODE_KEY } from "./preferences";

export function VisualModeToggle({
  visual,
  onChange,
  disabledReason,
  t
}: {
  visual: boolean;
  onChange: (visual: boolean) => void;
  /** Shown instead of switching when the document is too large. */
  disabledReason?: string;
  t: Translator;
}) {
  return (
    <div className="visual-toggle" role="radiogroup" aria-label={t("visual.toggle")} title={disabledReason ?? t("visual.hint")}>
      <button
        type="button"
        role="radio"
        aria-checked={!visual}
        className={!visual ? "is-active" : undefined}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onChange(false)}
      >
        {t("visual.code")}
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={visual}
        className={visual ? "is-active" : undefined}
        disabled={!!disabledReason}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onChange(true)}
      >
        {t("visual.visual")}
        <span className="visual-toggle-beta">{t("visual.beta")}</span>
      </button>
    </div>
  );
}
