import { describe, expect, it } from "vitest";
import { EditorSelection, EditorState, type TransactionSpec } from "@codemirror/state";
import {
  headingAt,
  insertCitation,
  insertFigure,
  insertLink,
  insertList,
  insertMath,
  insertReference,
  insertTable,
  latexHasChapters,
  relativePath,
  setHeading,
  toggleInline
} from "./formatting";

/** Builds a state from text where [ ] mark the selection (or | the cursor). */
function stateOf(marked: string): EditorState {
  const cursor = marked.indexOf("|");
  if (cursor >= 0) {
    return EditorState.create({ doc: marked.replace("|", ""), selection: { anchor: cursor } });
  }
  const from = marked.indexOf("[");
  const to = marked.indexOf("]") - 1;
  return EditorState.create({
    doc: marked.replace("[", "").replace("]", ""),
    selection: EditorSelection.single(from, to)
  });
}

/** Applies the spec and renders the result with the same markers. */
function apply(state: EditorState, spec: TransactionSpec): string {
  const next = state.update(spec).state;
  const { from, to } = next.selection.main;
  const text = next.doc.toString();
  if (from === to) return `${text.slice(0, from)}|${text.slice(from)}`;
  return `${text.slice(0, from)}[${text.slice(from, to)}]${text.slice(to)}`;
}

describe("toggleInline", () => {
  it("wraps and unwraps LaTeX bold", () => {
    const state = stateOf("a [kata] b");
    expect(apply(state, toggleInline(state, "latex", "bold"))).toBe("a \\textbf{[kata]} b");
    const wrapped = stateOf("a \\textbf{[kata]} b");
    expect(apply(wrapped, toggleInline(wrapped, "latex", "bold"))).toBe("a [kata] b");
  });

  it("unwraps a selection that includes the markup, and \\emph for italic", () => {
    const state = stateOf("[\\textit{kata}]");
    expect(apply(state, toggleInline(state, "latex", "italic"))).toBe("[kata]");
    const emph = stateOf("\\emph{[kata]}");
    expect(apply(emph, toggleInline(emph, "latex", "italic"))).toBe("[kata]");
  });

  it("puts the cursor inside empty markup", () => {
    const state = stateOf("x |y");
    expect(apply(state, toggleInline(state, "latex", "bold"))).toBe("x \\textbf{|}y");
    const typst = stateOf("x |y");
    expect(apply(typst, toggleInline(typst, "typst", "italic"))).toBe("x _|_y");
  });

  it("uses Typst strong markup", () => {
    const state = stateOf("[tebal]");
    expect(apply(state, toggleInline(state, "typst", "bold"))).toBe("*[tebal]*");
  });
});

describe("headings", () => {
  it("reads and changes the LaTeX heading of the cursor line", () => {
    const state = stateOf("\\section{Pen|dahuluan}\\label{sec:a}");
    expect(headingAt(state, "latex")).toBe("section");
    expect(apply(state, setHeading(state, "latex", "subsection"))).toBe(
      "\\subsection{Pendahuluan|}\\label{sec:a}"
    );
    expect(apply(state, setHeading(state, "latex", ""))).toBe("Pendahuluan|");
  });

  it("keeps the starred form and turns plain text into a heading", () => {
    const starred = stateOf("\\section*{Ucapan|}");
    expect(apply(starred, setHeading(starred, "latex", "chapter"))).toBe("\\chapter*{Ucapan|}");
    const plain = stateOf("  Metode Pene|litian");
    expect(apply(plain, setHeading(plain, "latex", "section"))).toBe("  \\section{Metode Penelitian|}");
  });

  it("handles Typst headings", () => {
    const state = stateOf("== Hasil|");
    expect(headingAt(state, "typst")).toBe("2");
    expect(apply(state, setHeading(state, "typst", "1"))).toBe("= Hasil|");
    expect(apply(state, setHeading(state, "typst", ""))).toBe("Hasil|");
    const plain = stateOf("Teks|");
    expect(headingAt(plain, "typst")).toBe("");
  });

  it("offers chapters only for book-like classes", () => {
    expect(latexHasChapters("\\documentclass[12pt]{report}")).toBe(true);
    expect(latexHasChapters("\\documentclass{book}")).toBe(true);
    expect(latexHasChapters("\\documentclass{article}")).toBe(false);
  });
});

describe("lists", () => {
  it("turns selected LaTeX lines into items", () => {
    const state = stateOf("[satu\ndua]");
    expect(apply(state, insertList(state, "latex", "bullet"))).toBe(
      "\\begin{itemize}\n  \\item satu\n  \\item dua\n\\end{itemize}|"
    );
  });

  it("starts an empty numbered list with the cursor on the first item", () => {
    const state = stateOf("|");
    expect(apply(state, insertList(state, "latex", "numbered"))).toBe(
      "\\begin{enumerate}\n  \\item |\n\\end{enumerate}"
    );
  });

  it("uses Typst markers", () => {
    const state = stateOf("[a\nb]");
    expect(apply(state, insertList(state, "typst", "numbered"))).toBe("+ a\n+ b|");
    const bullet = stateOf("a|");
    expect(apply(bullet, insertList(bullet, "typst", "bullet"))).toBe("- a|");
  });
});

describe("inserts", () => {
  it("wraps math around the selection", () => {
    const state = stateOf("[x^2]");
    expect(apply(state, insertMath(state, "latex", false))).toBe("$[x^2]$");
    expect(apply(state, insertMath(state, "latex", true))).toBe("\\[\n  [x^2]\n\\]");
    expect(apply(state, insertMath(state, "typst", true))).toBe("$ [x^2] $");
  });

  it("selects the address of a new link", () => {
    const state = stateOf("[situs]");
    expect(apply(state, insertLink(state, "latex", "teks"))).toBe("\\href{[https://]}{situs}");
    const empty = stateOf("|");
    expect(apply(empty, insertLink(empty, "typst", "teks"))).toBe('#link("[https://]")[teks]');
  });

  it("puts the cursor inside references and citations", () => {
    const state = stateOf("lihat |");
    expect(apply(state, insertReference(state, "latex"))).toBe("lihat \\ref{|}");
    expect(apply(state, insertCitation(state, "latex"))).toBe("lihat \\cite{|}");
    expect(apply(state, insertCitation(state, "typst"))).toBe("lihat @|");
  });

  it("inserts a figure on its own lines with the cursor in the caption", () => {
    const state = stateOf("Teks|");
    const result = apply(state, insertFigure(state, "latex", "gambar/Diagram Alir.png", { caption: "Keterangan", label: "gambar" }));
    expect(result).toBe(
      [
        "Teks",
        "\\begin{figure}[htbp]",
        "  \\centering",
        "  \\includegraphics[width=0.8\\linewidth]{gambar/Diagram Alir.png}",
        "  \\caption{[Keterangan]}",
        "  \\label{fig:diagram-alir}",
        "\\end{figure}"
      ].join("\n")
    );
  });

  it("inserts a Typst figure", () => {
    const state = stateOf("|");
    expect(apply(state, insertFigure(state, "typst", null, { caption: "Keterangan", label: "gambar" }))).toBe(
      '#figure(\n  image("gambar/nama-berkas.png", width: 80%),\n  caption: [[Keterangan]],\n) <fig:gambar>'
    );
  });

  it("builds tables of the chosen size", () => {
    const state = stateOf("|");
    const latex = apply(state, insertTable(state, "latex", 2, 3, { caption: "Judul", header: (n) => `K${n}` }));
    expect(latex).toContain("\\begin{tabular}{lll}");
    expect(latex).toContain("    K1 & K2 & K3 \\\\");
    expect(latex).toContain("     &  &  \\\\");
    expect(latex).toContain("\\caption{[Judul]}");
    const typst = apply(state, insertTable(state, "typst", 2, 2, { caption: "Judul", header: (n) => `K${n}` }));
    expect(typst).toContain("columns: 2,");
    expect(typst).toContain("[*K1*], [*K2*],");
    expect(typst).toContain("[], [],");
  });
});

describe("relativePath", () => {
  it("writes paths from the folder of a file", () => {
    expect(relativePath("main.tex", "gambar/a.png")).toBe("gambar/a.png");
    expect(relativePath("bab/bab1.typ", "bab/fig/a.png")).toBe("fig/a.png");
    expect(relativePath("bab/bab1.typ", "gambar/a.png")).toBe("../gambar/a.png");
  });
});
