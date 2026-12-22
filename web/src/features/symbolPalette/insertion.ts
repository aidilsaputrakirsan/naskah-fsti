// Naskah FSTI: how a palette symbol becomes text at the cursor, and the bridge
// that lets the palette reach the active CodeMirror view.

import { ViewPlugin, type EditorView } from "@codemirror/view";
import type { Extension } from "@codemirror/state";
import type { PaletteSymbol } from "./symbols";

export type PaletteLanguage = "latex" | "typst";

export type SymbolInsertion = {
  text: string;
  /** Cursor offset inside `text` after insertion. */
  cursor: number;
};

const LETTER = /[A-Za-z]/;
const WORD = /[A-Za-z0-9]/;

/**
 * Typst math mode starts and ends with an unescaped `$`. An odd count before
 * the cursor means the cursor sits inside an equation. Good enough for a
 * palette; it ignores `$` inside strings and comments.
 */
export function isInsideTypstMath(textBefore: string): boolean {
  let count = 0;
  for (let index = 0; index < textBefore.length; index += 1) {
    if (textBefore[index] === "\\") {
      index += 1;
      continue;
    }
    if (textBefore[index] === "$") count += 1;
  }
  return count % 2 === 1;
}

export function symbolInsertion(
  language: PaletteLanguage,
  symbol: PaletteSymbol,
  before: string,
  after: string
): SymbolInsertion {
  const nextChar = after.charAt(0);
  const prevChar = before.charAt(before.length - 1);
  if (language === "latex") {
    const code = symbol.latex;
    if (code.endsWith("{}")) return { text: code, cursor: code.length - 1 };
    // \alpha followed by a letter would read as one unknown command.
    const needsSpace = /\\[A-Za-z]+$/.test(code) && LETTER.test(nextChar);
    const text = needsSpace ? `${code} ` : code;
    return { text, cursor: text.length };
  }
  const name = symbol.typst;
  const wordLike = LETTER.test(name.charAt(0));
  const parens = name.endsWith("()");
  if (!isInsideTypstMath(before)) {
    const text = `$${name}$`;
    return { text, cursor: parens ? text.length - 2 : text.length };
  }
  const lead = wordLike && WORD.test(prevChar) ? " " : "";
  const trail = wordLike && !parens && WORD.test(nextChar) ? " " : "";
  const text = `${lead}${name}${trail}`;
  return { text, cursor: parens ? lead.length + name.length - 1 : text.length };
}

export type EditorHandle = {
  extension: Extension;
  insert: (language: PaletteLanguage, symbol: PaletteSymbol) => boolean;
};

/** Tracks the live editor view so the palette can insert at its cursor. */
export function createEditorHandle(): EditorHandle {
  let current: EditorView | null = null;
  const extension = ViewPlugin.define((view) => {
    current = view;
    return {
      destroy() {
        if (current === view) current = null;
      }
    };
  });
  const insert = (language: PaletteLanguage, symbol: PaletteSymbol) => {
    const view = current;
    if (!view || view.state.readOnly) return false;
    const { from, to } = view.state.selection.main;
    const line = view.state.doc.lineAt(from);
    const before =
      language === "typst" ? view.state.doc.sliceString(0, from) : view.state.doc.sliceString(line.from, from);
    const after = view.state.doc.sliceString(to, Math.min(view.state.doc.length, to + 1));
    const { text, cursor } = symbolInsertion(language, symbol, before, after);
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + cursor },
      userEvent: "input.type",
      scrollIntoView: true
    });
    view.focus();
    return true;
  };
  return { extension, insert };
}
