// @vitest-environment jsdom

import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PALETTE_SYMBOLS,
  SymbolPaletteButton,
  createEditorHandle,
  filterSymbols,
  isInsideTypstMath,
  symbolInsertion
} from "./index";

const t = (key: string) => key;
const symbol = (char: string) => {
  const found = PALETTE_SYMBOLS.find((item) => item.char === char);
  if (!found) throw new Error(`missing ${char}`);
  return found;
};

describe("symbol table", () => {
  it("has a LaTeX and Typst code for every symbol, without duplicates per category", () => {
    for (const item of PALETTE_SYMBOLS) {
      expect(item.latex).not.toBe("");
      expect(item.typst).not.toBe("");
    }
    const keys = PALETTE_SYMBOLS.map((item) => `${item.category}:${item.char}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("symbolInsertion for LaTeX", () => {
  it("inserts the command and separates it from a following letter", () => {
    expect(symbolInsertion("latex", symbol("α"), "$", "$")).toEqual({ text: "\\alpha", cursor: 6 });
    expect(symbolInsertion("latex", symbol("α"), "$", "x$")).toEqual({ text: "\\alpha ", cursor: 7 });
    expect(symbolInsertion("latex", symbol("≤"), "$a ", " b$").text).toBe("\\leq");
  });

  it("puts the cursor inside braces for commands that take an argument", () => {
    expect(symbolInsertion("latex", symbol("√"), "$", "$")).toEqual({ text: "\\sqrt{}", cursor: 6 });
    expect(symbolInsertion("latex", symbol("ℝ"), "$x \\in ", "$").text).toBe("\\mathbb{R}");
  });
});

describe("symbolInsertion for Typst", () => {
  it("detects math mode from unescaped dollar signs", () => {
    expect(isInsideTypstMath("Teks $x + ")).toBe(true);
    expect(isInsideTypstMath("Teks $x$ lalu ")).toBe(false);
    expect(isInsideTypstMath("Harga \\$5 dan ")).toBe(false);
  });

  it("wraps the symbol in math mode outside an equation", () => {
    expect(symbolInsertion("typst", symbol("α"), "Nilai ", "")).toEqual({ text: "$alpha$", cursor: 7 });
    expect(symbolInsertion("typst", symbol("√"), "", "")).toEqual({ text: "$sqrt()$", cursor: 6 });
  });

  it("inserts the bare name inside math, spaced away from neighbouring words", () => {
    expect(symbolInsertion("typst", symbol("≤"), "$a ", " b$").text).toBe("lt.eq");
    expect(symbolInsertion("typst", symbol("α"), "$2", "x$")).toEqual({ text: " alpha ", cursor: 7 });
    expect(symbolInsertion("typst", symbol("+"), "$a", "b$").text).toBe("+");
  });
});

describe("filterSymbols", () => {
  it("filters by category without a query and searches every category with one", () => {
    expect(filterSymbols("", "arrows", "latex").every((item) => item.category === "arrows")).toBe(true);
    expect(filterSymbols("\\leq", "greek", "latex").map((item) => item.char)).toEqual(["≤"]);
    expect(filterSymbols("lt.eq", "all", "typst").map((item) => item.char)).toEqual(["≤"]);
    expect(filterSymbols("tidak-ada", "all", "latex")).toEqual([]);
  });
});

describe("createEditorHandle", () => {
  let view: EditorView | null = null;
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("inserts at the cursor of the live editor", () => {
    const handle = createEditorHandle();
    view = new EditorView({
      state: EditorState.create({ doc: "Nilai $x  y$", selection: { anchor: 9 }, extensions: [handle.extension] }),
      parent: document.body
    });
    expect(handle.insert("typst", symbol("≤"))).toBe(true);
    expect(view.state.doc.toString()).toBe("Nilai $x lt.eq y$");
    expect(view.state.selection.main.head).toBe(14);
  });

  it("does nothing once the editor is gone", () => {
    const handle = createEditorHandle();
    view = new EditorView({ state: EditorState.create({ extensions: [handle.extension] }), parent: document.body });
    view.destroy();
    view = null;
    expect(handle.insert("latex", symbol("α"))).toBe(false);
  });
});

describe("SymbolPaletteButton", () => {
  it("opens, searches and inserts through the editor handle", () => {
    const insert = vi.fn(() => true);
    render(<SymbolPaletteButton language="latex" editor={{ extension: [], insert }} t={t} />);
    fireEvent.click(screen.getByRole("button", { name: /symbols.button/ }));
    expect(screen.getByRole("dialog", { name: "symbols.title" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "α \\alpha" }));
    expect(insert).toHaveBeenCalledWith("latex", expect.objectContaining({ char: "α" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "rightarrow" } });
    expect(screen.getByRole("button", { name: "→ \\rightarrow" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
