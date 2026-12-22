import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Translator } from "@/lib/i18n";
import { documentStats, type DocumentStats } from "./outline";
import "./outline.css";

const OPEN_STORAGE_KEY = "naskah-fsti.outline.open";
const RECOMPUTE_DELAY_MS = 300;

function readOpen(): boolean {
  try {
    return window.localStorage.getItem(OPEN_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

/** Recomputes the outline shortly after typing pauses, not on every keystroke. */
export function useDocumentStats(
  docs: Readonly<Record<string, string>>,
  entryPath: string,
  activePath: string
): DocumentStats {
  const [stats, setStats] = useState<DocumentStats>(() => documentStats(docs, entryPath, activePath));
  useEffect(() => {
    const timer = window.setTimeout(
      () => setStats(documentStats(docs, entryPath, activePath)),
      RECOMPUTE_DELAY_MS
    );
    return () => window.clearTimeout(timer);
  }, [docs, entryPath, activePath]);
  return stats;
}

export function DocumentOutline({
  stats,
  locale,
  onSelect,
  t
}: {
  stats: DocumentStats;
  locale: string;
  onSelect: (path: string, line: number) => void;
  t: Translator;
}) {
  const [open, setOpen] = useState(readOpen);
  const toggle = () => {
    setOpen((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(OPEN_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Storage can be unavailable (private mode); the panel still works.
      }
      return next;
    });
  };
  const baseLevel = stats.items.reduce((min, item) => Math.min(min, item.level), Number.POSITIVE_INFINITY);
  const words = t("outline.words", { count: stats.words.toLocaleString(locale) });

  return (
    <section className="nf-outline" data-open={open ? "true" : "false"}>
      <div className="nf-outline-header">
        <button type="button" className="nf-outline-toggle" aria-expanded={open} onClick={toggle}>
          {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
          <span>{t("outline.title")}</span>
        </button>
        <span
          className="nf-outline-words"
          title={t(stats.scope === "file" ? "outline.wordsFile" : "outline.wordsDocument")}
        >
          {words}
        </span>
      </div>
      {open &&
        (stats.items.length === 0 ? (
          <p className="nf-outline-empty">{t("outline.empty")}</p>
        ) : (
          <ol className="nf-outline-list">
            {stats.items.map((item, index) => (
              <li key={`${item.path}:${item.line}:${index}`}>
                <button
                  type="button"
                  className="nf-outline-item"
                  data-level={item.level - baseLevel}
                  style={{ paddingInlineStart: `${8 + (item.level - baseLevel) * 12}px` }}
                  title={t("outline.goTo", { title: item.title, line: item.line })}
                  onClick={() => onSelect(item.path, item.line)}
                >
                  {item.title}
                </button>
              </li>
            ))}
          </ol>
        ))}
    </section>
  );
}
