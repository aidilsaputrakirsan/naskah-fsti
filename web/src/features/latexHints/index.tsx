// Naskah FSTI: friendly explanations for common LaTeX compile errors.

import { useMemo, useState } from "react";
import { Check, Copy, Lightbulb } from "lucide-react";
import type { CompileDiagnostic } from "@/lib/typst";
import type { Translator } from "@/lib/i18n";
import { detectLatexHints } from "@/features/latexHints/hints";
import "@/features/latexHints/latexHints.css";

export const LATEX_AI_HELP_TOPIC = "latex-ai-code";

export function LatexCompileHints({
  diagnostics,
  errors,
  t
}: {
  diagnostics: readonly CompileDiagnostic[];
  errors: readonly string[];
  t: Translator;
}) {
  const hints = useMemo(() => detectLatexHints(diagnostics, errors), [diagnostics, errors]);
  const [copied, setCopied] = useState<string | null>(null);

  if (hints.length === 0) return null;

  async function copySnippet(snippet: string) {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(snippet);
      window.setTimeout(() => setCopied((current) => (current === snippet ? null : current)), 1500);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section className="latex-hints" aria-label={t("latexHints.label")}>
      {hints.map((hint) => (
        <div key={`${hint.id}:${JSON.stringify(hint.values)}`} className="latex-hint">
          <strong className="latex-hint-title">
            <Lightbulb size={13} aria-hidden />
            {t(`latexHints.${hint.id}.title`, hint.values)}
          </strong>
          <p className="latex-hint-body">{t(`latexHints.${hint.id}.body`, hint.values)}</p>
          {hint.snippet && (
            <div className="latex-hint-snippet">
              <pre className="selectable-text">{hint.snippet}</pre>
              <button
                type="button"
                className="latex-hint-copy"
                onClick={() => void copySnippet(hint.snippet ?? "")}
                aria-label={t("latexHints.copy")}
                title={copied === hint.snippet ? t("latexHints.copied") : t("latexHints.copy")}
              >
                {copied === hint.snippet ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
              </button>
            </div>
          )}
        </div>
      ))}
      <a
        className="latex-hints-more"
        href={`/help?topic=${LATEX_AI_HELP_TOPIC}`}
        target="_blank"
        rel="noopener"
      >
        {t("latexHints.more")}
      </a>
    </section>
  );
}
