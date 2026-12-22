// Naskah FSTI: math symbol palette for LaTeX and Typst files. A toolbar button
// opens a popover with search and categories; clicking a symbol inserts its
// code at the editor cursor and keeps the palette open for the next one.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sigma } from "lucide-react";
import type { Translator } from "@/lib/i18n";
import { PALETTE_SYMBOLS, SYMBOL_CATEGORIES, type PaletteSymbol, type SymbolCategory } from "./symbols";
import type { EditorHandle, PaletteLanguage } from "./insertion";
import "./symbolPalette.css";

export { createEditorHandle, symbolInsertion, isInsideTypstMath, type EditorHandle } from "./insertion";
export { PALETTE_SYMBOLS } from "./symbols";

type Filter = SymbolCategory | "all";

export function filterSymbols(query: string, category: Filter, language: PaletteLanguage): PaletteSymbol[] {
  const needle = query.trim().toLowerCase().replace(/^\\/, "");
  return PALETTE_SYMBOLS.filter((symbol) => {
    if (!needle) return category === "all" || symbol.category === category;
    const code = (language === "latex" ? symbol.latex : symbol.typst).toLowerCase().replace(/^\\/, "");
    return symbol.char === needle || code.includes(needle) || symbol.typst.toLowerCase().includes(needle);
  });
}

function codeFor(symbol: PaletteSymbol, language: PaletteLanguage): string {
  return language === "latex" ? symbol.latex : symbol.typst;
}

export function SymbolPaletteButton({
  language,
  editor,
  compact = false,
  className,
  t
}: {
  language: PaletteLanguage;
  editor: EditorHandle;
  /** Icon only, for the format toolbar. */
  compact?: boolean;
  className?: string;
  t: Translator;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Filter>("greek");
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchId = useId();

  const symbols = useMemo(() => filterSymbols(query, category, language), [category, language, query]);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      // Keep the 360px popover on screen when the button sits near the left edge.
      if (rect) {
        const right = Math.min(Math.max(8, window.innerWidth - rect.right), Math.max(8, window.innerWidth - 368));
        setPosition({ top: rect.bottom + 6, right });
      }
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

  const tabs: Filter[] = ["all", ...SYMBOL_CATEGORIES];

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={className ?? `symbol-palette-button${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={compact ? t("symbols.button") : undefined}
        title={t("symbols.hint")}
        onClick={() => setOpen((value) => !value)}
      >
        <Sigma size={compact ? 15 : 13} aria-hidden />
        {!compact && t("symbols.button")}
      </button>
      {open &&
        position &&
        createPortal(
          <div
            ref={popoverRef}
            className="symbol-palette"
            role="dialog"
            aria-label={t("symbols.title")}
            style={{ top: position.top, right: position.right }}
          >
            <div className="symbol-palette-head">
              <label htmlFor={searchId} className="symbol-palette-label">
                {t("symbols.title")}
              </label>
              <input
                id={searchId}
                type="search"
                className="symbol-palette-search"
                placeholder={t("symbols.search")}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoFocus
              />
            </div>
            {!query.trim() && (
              <div className="symbol-palette-tabs" role="tablist">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={category === tab}
                    className={category === tab ? "is-active" : undefined}
                    onClick={() => setCategory(tab)}
                  >
                    {t(`symbols.category.${tab}`)}
                  </button>
                ))}
              </div>
            )}
            {symbols.length === 0 ? (
              <p className="symbol-palette-empty">{t("symbols.empty")}</p>
            ) : (
              <div className="symbol-palette-grid">
                {symbols.map((symbol) => {
                  const code = codeFor(symbol, language);
                  return (
                    <button
                      key={`${symbol.category}:${symbol.char}`}
                      type="button"
                      className="symbol-palette-item"
                      title={code}
                      aria-label={`${symbol.char} ${code}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => editor.insert(language, symbol)}
                    >
                      {symbol.char}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="symbol-palette-foot">
              {language === "latex" ? t("symbols.footLatex") : t("symbols.footTypst")}
            </p>
          </div>,
          document.body
        )}
    </>
  );
}
