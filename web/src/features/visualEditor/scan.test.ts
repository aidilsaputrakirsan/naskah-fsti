import { describe, expect, it } from "vitest";
import { parseMacros, scanLatex, type Construct } from "./scan";

function kinds(text: string) {
  return scanLatex(text).constructs.map((construct) => construct.kind);
}

function only<K extends Construct["kind"]>(text: string, kind: K) {
  return scanLatex(text).constructs.filter((construct) => construct.kind === kind) as Array<
    Extract<Construct, { kind: K }>
  >;
}

const slice = (text: string, from: number, to: number) => text.slice(from, to);

describe("scanLatex", () => {
  it("folds the preamble up to the \\begin{document} line", () => {
    const text = "\\documentclass{report}\n\\usepackage{amsmath}\n\\begin{document}\nIsi\n\\end{document}\n";
    const { preamble } = scanLatex(text);
    expect(preamble).toEqual({ from: 0, to: text.indexOf("\nIsi"), lines: 3 });
    // A chapter file without \documentclass has no preamble.
    expect(scanLatex("\\begin{document}\nIsi").preamble).toBeNull();
  });

  it("finds headings with stars, short titles and nested markup", () => {
    const text = "\\section*[Pendek]{Analisis \\textit{Big Data}}\n\\subsection{Metode}";
    const headings = only(text, "heading");
    expect(headings.map((heading) => [heading.level, slice(text, heading.contentFrom, heading.contentTo)])).toEqual([
      [2, "Analisis \\textit{Big Data}"],
      [3, "Metode"]
    ]);
    const italic = only(text, "inline")[0];
    expect(slice(text, italic.contentFrom, italic.contentTo)).toBe("Big Data");
  });

  it("reads inline and display math, skipping escaped dollars and comments", () => {
    const text = "Harga \\$5 dan $x^2$ % $bukan$\n\\[ a \\\\] b \\]\n\\begin{equation}\\label{eq:e} E=mc^2 \\end{equation}";
    const math = only(text, "math");
    expect(math.map((item) => [item.display, item.tex.trim()])).toEqual([
      [false, "x^2"],
      [true, "a \\\\] b"],
      [true, "E=mc^2"]
    ]);
    expect(slice(text, math[2].from, math[2].from + math[2].editOffset)).toBe("\\begin{equation}");
  });

  it("maps math environments KaTeX lacks to ones it has", () => {
    const [align, multline] = only("\\begin{align}a&=b\\end{align}\n\\begin{multline}a\\\\b\\end{multline}", "math");
    expect(align.tex).toBe("\\begin{align*}a&=b\\end{align*}");
    expect(multline.tex).toBe("\\begin{gather*}a\\\\b\\end{gather*}");
  });

  it("does not treat a dollar across a blank line as math", () => {
    expect(kinds("Rp $5\n\nlalu 7$ lagi")).toEqual([]);
  });

  it("reads citations, references and labels", () => {
    const text = "\\citep[hlm.~3][]{knuth, lamport} \\ref{fig:a} \\label{sec:b}";
    expect(scanLatex("Gambar~\\ref{x}").constructs.map((item) => item.kind)).toEqual(["nbsp", "ref"]);
    const chips = scanLatex(text).constructs;
    expect(chips.map((chip) => [chip.kind, "text" in chip ? chip.text : ""])).toEqual([
      ["cite", "knuth, lamport"],
      ["ref", "fig:a"],
      ["label", "sec:b"]
    ]);
    const cite = chips[0];
    expect(text.slice(cite.from, cite.from + (cite as { editOffset: number }).editOffset)).toBe("\\citep[hlm.~3][]{");
  });

  it("numbers list items like LaTeX does", () => {
    const text = [
      "\\begin{enumerate}",
      "  \\item satu",
      "  \\begin{enumerate}",
      "    \\item dua",
      "  \\end{enumerate}",
      "  \\item tiga",
      "\\end{enumerate}",
      "\\begin{itemize}\\item a\\end{itemize}",
      "\\begin{description}\\item[Istilah] arti\\end{description}"
    ].join("\n");
    const items = only(text, "item");
    expect(items.map((item) => item.marker)).toEqual(["1.", "(a)", "2.", "•", ""]);
    const term = items[4];
    expect(slice(text, term.termFrom!, term.termTo!)).toBe("Istilah");
    expect(only(text, "envLine")).toHaveLength(8);
  });

  it("leaves verbatim content and unknown commands alone", () => {
    expect(kinds("\\begin{verbatim}$x$ \\textbf{a}\\end{verbatim} \\foo{$y$}")).toEqual(["math"]);
  });

  it("reads links", () => {
    const text = "\\href{https://itk.ac.id/a%20b}{situs ITK} \\url{https://x.y}";
    const links = only(text, "link");
    expect(links.map((link) => slice(text, link.contentFrom, link.contentTo))).toEqual(["situs ITK", "https://x.y"]);
  });
});

describe("parseMacros", () => {
  it("collects newcommand and math operators", () => {
    expect(
      parseMacros("\\newcommand{\\R}{\\mathbb{R}}\n\\renewcommand\\vec[1]{\\mathbf{#1}}\n\\DeclareMathOperator*{\\argmax}{arg\\,max}")
    ).toEqual({
      "\\R": "\\mathbb{R}",
      "\\vec": "\\mathbf{#1}",
      "\\argmax": "\\operatorname*{arg\\,max}"
    });
  });
});
