// Naskah FSTI: editing commands behind the format toolbar. Each takes the
// editor state and returns the change to dispatch, so they are easy to test
// and every edit goes through the normal typing path (collaboration,
// suggestion mode, undo).

import { EditorSelection, type EditorState, type TransactionSpec } from "@codemirror/state";

export type FormatLanguage = "latex" | "typst";
export type InlineStyle = "bold" | "italic";
export type ListKind = "bullet" | "numbered";

const USER_EVENT = "input.format";

const INLINE: Record<FormatLanguage, Record<InlineStyle, [string, string]>> = {
  latex: { bold: ["\\textbf{", "}"], italic: ["\\textit{", "}"] },
  typst: { bold: ["*", "*"], italic: ["_", "_"] }
};

/** Wraps each selection in bold/italic markup, or removes it when already wrapped. */
export function toggleInline(state: EditorState, language: FormatLanguage, style: InlineStyle): TransactionSpec {
  const [open, close] = INLINE[language][style];
  const alternates = language === "latex" && style === "italic" ? ["\\emph{", "\\textit{"] : [open];
  const result = state.changeByRange((range) => {
    for (const candidate of alternates) {
      const before = state.sliceDoc(range.from - candidate.length, range.from);
      const after = state.sliceDoc(range.to, range.to + close.length);
      if (before === candidate && after === close) {
        return {
          changes: [
            { from: range.from - candidate.length, to: range.from },
            { from: range.to, to: range.to + close.length }
          ],
          range: EditorSelection.range(range.from - candidate.length, range.to - candidate.length)
        };
      }
    }
    const text = state.sliceDoc(range.from, range.to);
    for (const candidate of alternates) {
      if (text.startsWith(candidate) && text.endsWith(close) && text.length >= candidate.length + close.length) {
        const inner = text.slice(candidate.length, text.length - close.length);
        return {
          changes: { from: range.from, to: range.to, insert: inner },
          range: EditorSelection.range(range.from, range.from + inner.length)
        };
      }
    }
    return {
      changes: [
        { from: range.from, insert: open },
        { from: range.to, insert: close }
      ],
      range: EditorSelection.range(range.from + open.length, range.to + open.length)
    };
  });
  return { ...result, userEvent: USER_EVENT, scrollIntoView: true };
}

/** LaTeX sectioning commands offered by the heading menu, outermost first. */
export const LATEX_HEADINGS = ["chapter", "section", "subsection", "subsubsection", "paragraph"] as const;
export type LatexHeading = (typeof LATEX_HEADINGS)[number];
const LATEX_HEADING_LINE =
  /^(\s*)\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)(\*?)\s*\{((?:[^{}]|\{[^{}]*\})*)\}(\s*(?:\\label\{[^}]*\})?\s*)$/;
const TYPST_HEADING_LINE = /^(\s*)(=+)\s+(.*)$/;

/** Classes whose documents have \chapter. */
const CHAPTER_CLASSES = /\\documentclass(?:\[[^\]]*\])?\{(?:report|book|memoir|scrreprt|scrbook|thesis|[A-Za-z-]*thesis)\}/;

export function latexHasChapters(entrySource: string): boolean {
  return CHAPTER_CLASSES.test(entrySource);
}

/**
 * The heading of the cursor line: "" for normal text, the command name for
 * LaTeX ("section"), the level for Typst ("2").
 */
export function headingAt(state: EditorState, language: FormatLanguage): string {
  const line = state.doc.lineAt(state.selection.main.head).text;
  if (language === "latex") return LATEX_HEADING_LINE.exec(line)?.[2] ?? "";
  const match = TYPST_HEADING_LINE.exec(line);
  return match ? String(Math.min(6, match[2].length)) : "";
}

/** Turns the cursor line into the heading `value` (see headingAt), or back into normal text with "". */
export function setHeading(state: EditorState, language: FormatLanguage, value: string): TransactionSpec {
  const line = state.doc.lineAt(state.selection.main.head);
  let insert: string;
  let cursorInText: number;
  if (language === "latex") {
    const match = LATEX_HEADING_LINE.exec(line.text);
    const indent = match ? match[1] : /^\s*/.exec(line.text)![0];
    const title = match ? match[4] : line.text.trim();
    const trailer = match ? match[5] : "";
    if (!value) {
      insert = `${indent}${title}`;
      cursorInText = insert.length;
    } else {
      const command = `\\${value}${match ? match[3] : ""}{`;
      insert = `${indent}${command}${title}}${trailer}`;
      cursorInText = indent.length + command.length + title.length;
    }
  } else {
    const match = TYPST_HEADING_LINE.exec(line.text);
    const indent = match ? match[1] : /^\s*/.exec(line.text)![0];
    const title = match ? match[3] : line.text.trim();
    const level = Math.max(0, Math.min(6, Number(value) || 0));
    insert = level === 0 ? `${indent}${title}` : `${indent}${"=".repeat(level)} ${title}`;
    cursorInText = insert.length;
  }
  return {
    changes: { from: line.from, to: line.to, insert },
    selection: { anchor: line.from + cursorInText },
    userEvent: USER_EVENT,
    scrollIntoView: true
  };
}

function selectedLines(state: EditorState) {
  const { from, to } = state.selection.main;
  const first = state.doc.lineAt(from);
  const last = state.doc.lineAt(to > from && state.doc.lineAt(to).from === to ? to - 1 : to);
  return { first, last };
}

/** Turns the selected lines into a list, one item per non-empty line. */
export function insertList(state: EditorState, language: FormatLanguage, kind: ListKind): TransactionSpec {
  const { first, last } = selectedLines(state);
  const lines = state.sliceDoc(first.from, last.to).split("\n");
  const items = lines.map((text) => text.trim()).filter(Boolean);
  const indent = /^\s*/.exec(first.text)![0];
  let insert: string;
  let cursor: number;
  if (language === "latex") {
    const environment = kind === "bullet" ? "itemize" : "enumerate";
    const body = (items.length > 0 ? items : [""]).map((item) => `${indent}  \\item ${item}`);
    insert = [`${indent}\\begin{${environment}}`, ...body, `${indent}\\end{${environment}}`].join("\n");
    cursor = items.length > 0 ? insert.length : `${indent}\\begin{${environment}}\n${indent}  \\item `.length;
  } else {
    const marker = kind === "bullet" ? "- " : "+ ";
    insert = (items.length > 0 ? items : [""]).map((item) => `${indent}${marker}${item}`).join("\n");
    cursor = insert.length;
  }
  return {
    changes: { from: first.from, to: last.to, insert },
    selection: { anchor: first.from + cursor },
    userEvent: USER_EVENT,
    scrollIntoView: true
  };
}

/** Replaces the main selection with `before + selection + after` and puts the cursor at `cursorAt`. */
function wrapSelection(
  state: EditorState,
  build: (selected: string) => { insert: string; cursor: number; cursorEnd?: number }
): TransactionSpec {
  const { from, to } = state.selection.main;
  const { insert, cursor, cursorEnd } = build(state.sliceDoc(from, to));
  return {
    changes: { from, to, insert },
    selection: EditorSelection.range(from + cursor, from + (cursorEnd ?? cursor)),
    userEvent: USER_EVENT,
    scrollIntoView: true
  };
}

export function insertMath(state: EditorState, language: FormatLanguage, display: boolean): TransactionSpec {
  return wrapSelection(state, (selected) => {
    if (language === "latex") {
      const [open, close] = display ? ["\\[\n  ", "\n\\]"] : ["$", "$"];
      return { insert: `${open}${selected}${close}`, cursor: open.length, cursorEnd: open.length + selected.length };
    }
    const [open, close] = display ? ["$ ", " $"] : ["$", "$"];
    return { insert: `${open}${selected}${close}`, cursor: open.length, cursorEnd: open.length + selected.length };
  });
}

/** Inserts a link around the selected text, with the cursor on the address. */
export function insertLink(state: EditorState, language: FormatLanguage, placeholderText: string): TransactionSpec {
  return wrapSelection(state, (selected) => {
    const text = selected || placeholderText;
    if (language === "latex") {
      const insert = `\\href{https://}{${text}}`;
      return { insert, cursor: "\\href{".length, cursorEnd: "\\href{https://".length };
    }
    const insert = `#link("https://")[${text}]`;
    return { insert, cursor: '#link("'.length, cursorEnd: '#link("https://'.length };
  });
}

/** Inserts a cross-reference; for LaTeX the cursor lands inside the braces. */
export function insertReference(state: EditorState, language: FormatLanguage): TransactionSpec {
  return wrapSelection(state, (selected) =>
    language === "latex"
      ? { insert: `\\ref{${selected}}`, cursor: 5 + selected.length }
      : { insert: `@${selected}`, cursor: 1 + selected.length }
  );
}

/** Inserts a citation; for LaTeX the cursor lands inside \cite{} so the reference search opens. */
export function insertCitation(state: EditorState, language: FormatLanguage): TransactionSpec {
  return wrapSelection(state, (selected) =>
    language === "latex"
      ? { insert: `\\cite{${selected}}`, cursor: 6 + selected.length }
      : { insert: `@${selected}`, cursor: 1 + selected.length }
  );
}

/**
 * Inserts a multi-line block on its own lines, replacing the selection, and
 * selects the text between the SELECT_START and SELECT_END markers in `block`
 * (the caption placeholder) so typing replaces it.
 */
function blockInsertion(state: EditorState, block: string): TransactionSpec {
  const { from, to } = state.selection.main;
  const startLine = state.doc.lineAt(from);
  const endLine = state.doc.lineAt(to);
  const prefix = state.sliceDoc(startLine.from, from).trim() ? "\n" : "";
  const suffix = state.sliceDoc(to, endLine.to).trim() ? "\n" : "";
  const selectFrom = block.indexOf(SELECT_START);
  const clean = block.replace(SELECT_START, "");
  const selectTo = clean.indexOf(SELECT_END);
  const text = clean.replace(SELECT_END, "");
  const base = from + prefix.length;
  return {
    changes: { from, to, insert: `${prefix}${text}${suffix}` },
    selection: EditorSelection.range(base + selectFrom, base + selectTo),
    userEvent: USER_EVENT,
    scrollIntoView: true
  };
}

const SELECT_START = "\u0000";
const SELECT_END = "\u0001";
const placeholder = (text: string) => `${SELECT_START}${text}${SELECT_END}`;


export type FigureLabels = { caption: string; label: string };

function labelSlug(path: string): string {
  const base = path.split("/").pop() ?? path;
  return (
    base
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "gambar"
  );
}

/** Inserts a figure for `imagePath` (relative to the project root) with caption and label. */
export function insertFigure(
  state: EditorState,
  language: FormatLanguage,
  imagePath: string | null,
  labels: FigureLabels
): TransactionSpec {
  const path = imagePath ?? "gambar/nama-berkas.png";
  const slug = imagePath ? labelSlug(imagePath) : labels.label;
  if (language === "latex") {
    const block = [
      "\\begin{figure}[htbp]",
      "  \\centering",
      `  \\includegraphics[width=0.8\\linewidth]{${path}}`,
      `  \\caption{${placeholder(labels.caption)}}`,
      `  \\label{fig:${slug}}`,
      "\\end{figure}"
    ].join("\n");
    return blockInsertion(state, block);
  }
  const block = `#figure(\n  image("${path}", width: 80%),\n  caption: [${placeholder(labels.caption)}],\n) <fig:${slug}>`;
  return blockInsertion(state, block);
}

/** Inserts an empty `rows` x `columns` table with a header row. */
export function insertTable(
  state: EditorState,
  language: FormatLanguage,
  rows: number,
  columns: number,
  labels: { caption: string; header: (column: number) => string }
): TransactionSpec {
  const safeRows = Math.max(1, Math.min(20, rows));
  const safeColumns = Math.max(1, Math.min(12, columns));
  const headers = Array.from({ length: safeColumns }, (_, index) => labels.header(index + 1));
  if (language === "latex") {
    const empty = Array.from({ length: safeColumns }, () => "").join(" & ");
    const body = Array.from({ length: Math.max(0, safeRows - 1) }, () => `    ${empty} \\\\`);
    const block = [
      "\\begin{table}[htbp]",
      "  \\centering",
      `  \\caption{${placeholder(labels.caption)}}`,
      "  \\label{tab:tabel}",
      `  \\begin{tabular}{${"l".repeat(safeColumns)}}`,
      "    \\hline",
      `    ${headers.join(" & ")} \\\\`,
      "    \\hline",
      ...body,
      "    \\hline",
      "  \\end{tabular}",
      "\\end{table}"
    ].join("\n");
    return blockInsertion(state, block);
  }
  const cells = [
    `    ${headers.map((header) => `[*${header}*]`).join(", ")},`,
    ...Array.from({ length: Math.max(0, safeRows - 1) }, () => `    ${Array.from({ length: safeColumns }, () => "[]").join(", ")},`)
  ];
  const block = [
    "#figure(",
    "  table(",
    `    columns: ${safeColumns},`,
    ...cells,
    "  ),",
    `  caption: [${placeholder(labels.caption)}],`,
    ") <tab:tabel>"
  ].join("\n");
  return blockInsertion(state, block);
}

/**
 * `target` written relative to the folder of `fromFile` (both project paths),
 * as \includegraphics (from the main file) and Typst image() (from the
 * current file) expect.
 */
export function relativePath(fromFile: string, target: string): string {
  const fromParts = fromFile.split("/").filter(Boolean).slice(0, -1);
  const targetParts = target.split("/").filter(Boolean);
  let shared = 0;
  while (shared < fromParts.length && shared < targetParts.length - 1 && fromParts[shared] === targetParts[shared]) {
    shared += 1;
  }
  const ups = fromParts.length - shared;
  return [...Array.from({ length: ups }, () => ".."), ...targetParts.slice(shared)].join("/");
}
