import { useMemo, useState } from "react";
import { ArrowRightLeft, Check, Copy, Search } from "lucide-react";
import { UiInput } from "@/components/ui";
import type { Translator, UiLocale } from "@/lib/i18n";
import type { WorkspaceOptionalPanelDescriptor } from "@/pages/workspace/types";
import {
  LATEX_TYPST_CATEGORIES,
  LATEX_TYPST_EQUIVALENTS,
  filterLatexTypstEquivalents
} from "@/features/latexTypstHelp/equivalents";
import { LatexConverter } from "@/features/latexTypstHelp/LatexConverter";
import "@/features/latexTypstHelp/latex-typst-help.css";

export const LATEX_TYPST_HELP_PANEL_ID = "feature:latex_typst_help" as const;
export const TYPST_GUIDE_FOR_LATEX_USERS_URL =
  "https://typst.app/docs/guides/guide-for-latex-users/";

export function latexTypstHelpWorkspacePanel(
  active: boolean,
  t: Translator
): WorkspaceOptionalPanelDescriptor {
  return {
    panel: LATEX_TYPST_HELP_PANEL_ID,
    label: t("latexHelp.panelLabel"),
    icon: <ArrowRightLeft size={14} aria-hidden />,
    active
  };
}

export function LatexTypstHelpPanel({
  width,
  locale,
  onInsert,
  insertUnavailableReason,
  t
}: {
  width: number;
  locale: UiLocale;
  /** Naskah FSTI: inserts converted Typst at the editor cursor. */
  onInsert?: (typst: string) => void;
  insertUnavailableReason?: string;
  t: Translator;
}) {
  const [view, setView] = useState<"convert" | "table">("convert");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const noteLocale = locale === "id" ? "id" : "en";
  const entries = useMemo(
    () => filterLatexTypstEquivalents(LATEX_TYPST_EQUIVALENTS, query, noteLocale),
    [noteLocale, query]
  );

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
    <aside className="panel panel-right latex-typst-help" style={{ width }}>
      <div className="panel-header">
        <h2 className="latex-typst-help-title">
          <ArrowRightLeft size={13} aria-hidden />
          {t("latexHelp.title")}
        </h2>
      </div>
      <div className="panel-content latex-typst-help-body">
        <div className="latex-typst-help-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={view === "convert"}
            className={view === "convert" ? "is-active" : undefined}
            onClick={() => setView("convert")}
          >
            {t("latexHelp.tabConvert")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "table"}
            className={view === "table" ? "is-active" : undefined}
            onClick={() => setView("table")}
          >
            {t("latexHelp.tabTable")}
          </button>
        </div>
        {view === "convert" ? (
          <LatexConverter onInsert={onInsert} insertUnavailableReason={insertUnavailableReason} t={t} />
        ) : (
        <>
        <p className="latex-typst-help-intro">{t("latexHelp.description")}</p>
        <div className="latex-typst-help-search">
          <Search size={14} aria-hidden />
          <UiInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("latexHelp.searchPlaceholder")}
            aria-label={t("latexHelp.searchPlaceholder")}
          />
        </div>
        {entries.length === 0 && <p className="latex-typst-help-empty">{t("latexHelp.noResults")}</p>}
        {LATEX_TYPST_CATEGORIES.map((category) => {
          const rows = entries.filter((entry) => entry.category === category);
          if (rows.length === 0) return null;
          return (
            <section key={category} className="latex-typst-help-group">
              <h3>{t(`latexHelp.category.${category}`)}</h3>
              <ul>
                {rows.map((entry) => (
                  <li key={entry.latex} className="latex-typst-help-row">
                    <span className="latex-typst-help-note">{entry.note[noteLocale]}</span>
                    <code className="latex-typst-help-latex" title="LaTeX">{entry.latex}</code>
                    <div className="latex-typst-help-typst">
                      <code title="Typst">{entry.typst}</code>
                      <button
                        type="button"
                        className="latex-typst-help-copy"
                        onClick={() => void copySnippet(entry.typst)}
                        aria-label={t("latexHelp.copy")}
                        title={copied === entry.typst ? t("latexHelp.copied") : t("latexHelp.copy")}
                      >
                        {copied === entry.typst ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        </>
        )}
        <a
          className="latex-typst-help-guide"
          href={TYPST_GUIDE_FOR_LATEX_USERS_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("latexHelp.fullGuide")}
        </a>
      </div>
    </aside>
  );
}
