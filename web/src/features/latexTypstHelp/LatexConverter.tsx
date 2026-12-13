import { useEffect, useMemo, useState } from "react";
import { Check, Copy, CornerDownLeft, TriangleAlert } from "lucide-react";
import type { Translator } from "@/lib/i18n";
import type { ConversionResult, ConversionWarning } from "@/features/latexTypstHelp/convert";

type Convert = (input: string) => ConversionResult;

const EXAMPLE = "Menurut \\cite{lee2021}, nilai $\\alpha \\leq 0.05$ dipakai:\n\\begin{equation}\\label{eq:rerata}\n  \\bar{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i\n\\end{equation}";

function warningText(warning: ConversionWarning, t: Translator) {
  switch (warning.kind) {
    case "unknownCommand":
      return t("latexHelp.warning.unknownCommand", { command: warning.command });
    case "unknownEnvironment":
      return t("latexHelp.warning.unknownEnvironment", { environment: warning.environment });
    case "mathError":
      return t("latexHelp.warning.mathError", { message: warning.message });
    case "imageOptions":
      return t("latexHelp.warning.imageOptions");
  }
}

/**
 * Naskah FSTI: paste LaTeX, get Typst. The converter (and tex2typst) is loaded
 * only when this view is first shown.
 */
export function LatexConverter({
  onInsert,
  insertUnavailableReason,
  t
}: {
  /** Inserts Typst at the editor cursor; absent when no Typst file is open for writing. */
  onInsert?: (typst: string) => void;
  insertUnavailableReason?: string;
  t: Translator;
}) {
  const [convert, setConvert] = useState<Convert | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [inserted, setInserted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    import("@/features/latexTypstHelp/convert")
      .then((module) => {
        if (!cancelled) setConvert(() => module.convertLatexToTypst);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const result = useMemo(() => (convert ? convert(input) : null), [convert, input]);
  const output = result?.output ?? "";

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="latex-converter" aria-label={t("latexHelp.convertTitle")}>
      <p className="latex-typst-help-intro">{t("latexHelp.convertIntro")}</p>
      <label className="latex-converter-label" htmlFor="latex-converter-input">
        {t("latexHelp.inputLabel")}
      </label>
      <textarea
        id="latex-converter-input"
        className="latex-converter-input"
        value={input}
        spellCheck={false}
        placeholder={EXAMPLE}
        onChange={(event) => {
          setInput(event.target.value);
          setInserted(false);
        }}
      />
      <div className="latex-converter-label-row">
        <span className="latex-converter-label">{t("latexHelp.outputLabel")}</span>
        {!input && (
          <button type="button" className="latex-converter-link" onClick={() => setInput(EXAMPLE)}>
            {t("latexHelp.tryExample")}
          </button>
        )}
      </div>
      {loadFailed ? (
        <p className="latex-converter-warning" role="alert">{t("latexHelp.loadFailed")}</p>
      ) : (
        <pre className="latex-converter-output" aria-live="polite" data-testid="latex-converter-output">
          {convert ? output || t("latexHelp.outputEmpty") : t("latexHelp.loading")}
        </pre>
      )}
      {result && result.warnings.length > 0 && (
        <ul className="latex-converter-warnings">
          {result.warnings.map((warning) => (
            <li key={JSON.stringify(warning)} className="latex-converter-warning">
              <TriangleAlert size={13} aria-hidden />
              <span>{warningText(warning, t)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="latex-converter-actions">
        <button type="button" className="latex-converter-button" disabled={!output} onClick={() => void copyOutput()}>
          {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          {copied ? t("latexHelp.copied") : t("latexHelp.copyResult")}
        </button>
        <button
          type="button"
          className="latex-converter-button latex-converter-button--primary"
          disabled={!output || !onInsert}
          title={!onInsert ? insertUnavailableReason : undefined}
          onClick={() => {
            if (!onInsert || !output) return;
            onInsert(output);
            setInserted(true);
          }}
        >
          {inserted ? <Check size={13} aria-hidden /> : <CornerDownLeft size={13} aria-hidden />}
          {inserted ? t("latexHelp.inserted") : t("latexHelp.insert")}
        </button>
      </div>
      {!onInsert && insertUnavailableReason && (
        <p className="latex-typst-help-intro">{insertUnavailableReason}</p>
      )}
      <p className="latex-typst-help-intro">{t("latexHelp.convertNote")}</p>
    </section>
  );
}
