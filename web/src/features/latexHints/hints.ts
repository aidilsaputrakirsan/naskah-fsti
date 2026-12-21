// Naskah FSTI: turn common LaTeX log errors into actionable, localized hints.
//
// LaTeX code pasted from AI chat tools usually targets a desktop TeX
// installation (system fonts, LuaLaTeX, shell escape). The browser compiler
// cannot provide those, so we recognize the resulting errors and show the
// replacement that works here. Detection is pure so it can be unit tested.

import type { CompileDiagnostic } from "@/lib/typst";

export type LatexHintId =
  | "fontNotFound"
  | "fontUpload"
  | "luatexOnly"
  | "shellEscape"
  | "missingPackage"
  | "missingFile";

export type LatexHint = {
  id: LatexHintId;
  /** Values interpolated into the hint's translated text. */
  values: Record<string, string>;
  /** Copyable LaTeX replacement, kept out of i18n because braces would clash with placeholders. */
  snippet?: string;
};

type FontFamily = {
  /** Base file name used by fontspec, e.g. "texgyretermes". */
  base: string;
  extension: ".otf" | ".ttf";
  /** Suffix style used by the font files in TeX Live. */
  style: "lower" | "title";
  /** Human-readable name shown in the hint. */
  label: string;
  command?: "\\setmainfont" | "\\setsansfont" | "\\setmonofont";
};

const TEX_GYRE_TERMES: FontFamily = {
  base: "texgyretermes",
  extension: ".otf",
  style: "lower",
  label: "TeX Gyre Termes"
};
const TEX_GYRE_HEROS: FontFamily = {
  base: "texgyreheros",
  extension: ".otf",
  style: "lower",
  label: "TeX Gyre Heros"
};
const TEX_GYRE_PAGELLA: FontFamily = {
  base: "texgyrepagella",
  extension: ".otf",
  style: "lower",
  label: "TeX Gyre Pagella"
};
const TEX_GYRE_CURSOR: FontFamily = {
  base: "texgyrecursor",
  extension: ".otf",
  style: "lower",
  label: "TeX Gyre Cursor",
  command: "\\setmonofont"
};

/** Common desktop font names mapped to a TeX Live font that works in the browser. */
const FONT_SUBSTITUTES: Record<string, FontFamily> = {
  timesnewroman: TEX_GYRE_TERMES,
  times: TEX_GYRE_TERMES,
  texgyretermes: TEX_GYRE_TERMES,
  arial: TEX_GYRE_HEROS,
  helvetica: TEX_GYRE_HEROS,
  texgyreheros: TEX_GYRE_HEROS,
  palatino: TEX_GYRE_PAGELLA,
  palatinolinotype: TEX_GYRE_PAGELLA,
  bookantiqua: TEX_GYRE_PAGELLA,
  couriernew: TEX_GYRE_CURSOR,
  courier: TEX_GYRE_CURSOR,
  calibri: { base: "Carlito", extension: ".ttf", style: "title", label: "Carlito" },
  carlito: { base: "Carlito", extension: ".ttf", style: "title", label: "Carlito" },
  cambria: { base: "Caladea", extension: ".ttf", style: "title", label: "Caladea" },
  caladea: { base: "Caladea", extension: ".ttf", style: "title", label: "Caladea" },
  notoserif: { base: "NotoSerif", extension: ".ttf", style: "title", label: "Noto Serif" },
  notosans: { base: "NotoSans", extension: ".ttf", style: "title", label: "Noto Sans" },
  garamond: { base: "EBGaramond", extension: ".otf", style: "title", label: "EB Garamond" },
  ebgaramond: { base: "EBGaramond", extension: ".otf", style: "title", label: "EB Garamond" }
};

function normalizeFontName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function fontspecSnippet(family: FontFamily, path?: string) {
  const suffix = (lower: string, title: string) => (family.style === "lower" ? lower : title);
  const lines = [
    `${family.command ?? "\\setmainfont"}{${family.base}}[`,
    ...(path ? [`  Path           = ${path},`] : []),
    `  Extension      = ${family.extension},`,
    `  UprightFont    = *-${suffix("regular", "Regular")},`,
    `  BoldFont       = *-${suffix("bold", "Bold")},`,
    `  ItalicFont     = *-${suffix("italic", "Italic")},`,
    `  BoldItalicFont = *-${suffix("bolditalic", "BoldItalic")}`,
    "]"
  ];
  return lines.join("\n");
}

const SHELL_ESCAPE_SNIPPET = [
  "\\usepackage{listings}",
  "\\lstset{basicstyle=\\ttfamily\\small, breaklines=true, frame=single}",
  "",
  "\\begin{lstlisting}[language=Python]",
  "print(\"Halo\")",
  "\\end{lstlisting}"
].join("\n");

function hintsFromText(text: string): LatexHint[] {
  const hints: LatexHint[] = [];

  for (const match of text.matchAll(/The font "([^"]+)" cannot be\s+found/gi)) {
    const font = (match[1] ?? "").trim();
    if (!font) continue;
    const substitute = FONT_SUBSTITUTES[normalizeFontName(font)];
    if (substitute) {
      hints.push({
        id: "fontNotFound",
        values: { font, substitute: substitute.label },
        snippet: fontspecSnippet(substitute)
      });
    } else {
      const base = font.replace(/\s+/g, "");
      hints.push({
        id: "fontUpload",
        values: { font, base },
        snippet: fontspecSnippet(
          { base, extension: ".ttf", style: "title", label: font },
          "fonts/"
        )
      });
    }
  }

  if (/lua(?:la)?tex|\\directlua|luacode|luaotfload/i.test(text)) {
    hints.push({ id: "luatexOnly", values: {} });
  }

  if (/minted|shell[- ]escape|\\write18|pygmentize/i.test(text)) {
    hints.push({ id: "shellEscape", values: {}, snippet: SHELL_ESCAPE_SNIPPET });
  }

  for (const match of text.matchAll(/File [`'"]([^`'"\s]+)['"] not found/gi)) {
    const file = match[1] ?? "";
    if (!file) continue;
    if (/\.(?:sty|cls)$/i.test(file)) {
      hints.push({ id: "missingPackage", values: { file } });
    } else {
      hints.push({ id: "missingFile", values: { file } });
    }
  }

  for (const match of text.matchAll(/Unable to load picture or PDF file ['`"]([^'`"]+)['`"]/gi)) {
    const file = match[1] ?? "";
    if (file) hints.push({ id: "missingFile", values: { file } });
  }

  return hints;
}

export const MAX_LATEX_HINTS = 3;

/** Collect unique hints for a failed LaTeX compile, most specific first. */
export function detectLatexHints(
  diagnostics: readonly CompileDiagnostic[],
  errors: readonly string[]
): LatexHint[] {
  const texts = [
    ...diagnostics.map((diagnostic) => `${diagnostic.message}\n${diagnostic.raw}`),
    ...errors
  ];
  const seen = new Set<string>();
  const result: LatexHint[] = [];
  for (const text of texts) {
    for (const hint of hintsFromText(text)) {
      const key = `${hint.id}:${JSON.stringify(hint.values)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(hint);
      if (result.length >= MAX_LATEX_HINTS) return result;
    }
  }
  return result;
}
