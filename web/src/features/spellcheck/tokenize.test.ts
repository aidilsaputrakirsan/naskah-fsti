import { describe, expect, it } from "vitest";
import { isCheckable, spellModeForPath, spellTokens } from "./tokenize";

const words = (text: string, mode: Parameters<typeof spellTokens>[1]) =>
  spellTokens(text, mode).map((token) => token.word);

describe("spellModeForPath", () => {
  it("checks prose files only", () => {
    expect(spellModeForPath("bab/bab1.tex")).toBe("latex");
    expect(spellModeForPath("main.typ")).toBe("typst");
    expect(spellModeForPath("README.md")).toBe("markdown");
    expect(spellModeForPath("catatan.txt")).toBe("plain");
    expect(spellModeForPath("pustaka.bib")).toBeNull();
    expect(spellModeForPath("gaya.sty")).toBeNull();
  });
});

describe("LaTeX", () => {
  it("skips the preamble, commands, citations, labels, math, and comments", () => {
    const source = [
      "\\documentclass{article}",
      "\\usepackage{indentfirst}",
      "\\begin{document}",
      "\\section{Metode Penelitian}\\label{sec:metode}",
      "Penelitian ini bertujaun menganalisis data \\cite[hlm.~3]{knuth1984} dan $x^2 + y$.",
      "% catatan pribadi yang tidk diperiksa",
      "Lihat Gambar~\\ref{fig:arsitektur} dan \\textbf{hasil utama}.",
      "\\begin{equation} E = mc^2 \\end{equation}",
      "\\includegraphics[width=0.5\\linewidth]{gambar/diagram-alir}",
      "\\end{document}"
    ].join("\n");
    expect(words(source, "latex")).toEqual([
      "Metode",
      "Penelitian",
      "Penelitian",
      "ini",
      "bertujaun",
      "menganalisis",
      "data",
      "dan",
      "Lihat",
      "Gambar",
      "dan",
      "hasil",
      "utama"
    ]);
  });

  it("keeps offsets pointing at the original text", () => {
    const source = "\\textit{kata salah} lagi";
    for (const token of spellTokens(source, "latex")) {
      expect(source.slice(token.from, token.to)).toBe(token.word);
    }
  });

  it("checks a chapter file without \\begin{document}", () => {
    expect(words("\\chapter{Pendahuluan}\nLatar belakang.", "latex")).toEqual(["Pendahuluan", "Latar", "belakang"]);
  });

  it("keeps escaped percent signs and URLs out of the way", () => {
    expect(words("Naik 50\\% menurut \\url{https://itk.ac.id} atau www.contoh.com", "latex")).toEqual([
      "Naik",
      "menurut",
      "atau"
    ]);
  });
});

describe("Typst", () => {
  it("skips code, math, labels, references, and raw text but keeps content blocks", () => {
    const source = [
      '#set page(paper: "a4")',
      "= Pendahuluan <intro>",
      "Teks *penting* dengan $x^2$ dan @knuth1984.",
      '#figure(image("gambar/a.png", width: 80%), caption: [Diagram alir sistem])',
      "`kode_mentah` dan ```py\nprint('halo')\n```",
      "// komentar diabaikan"
    ].join("\n");
    expect(words(source, "typst")).toEqual([
      "Pendahuluan",
      "Teks",
      "penting",
      "dengan",
      "dan",
      "Diagram",
      "alir",
      "sistem",
      "dan"
    ]);
  });
});

describe("Markdown", () => {
  it("skips code and link targets", () => {
    expect(words("Lihat [panduan](https://contoh.id/panduan) dan `npm install`.", "markdown")).toEqual([
      "Lihat",
      "panduan",
      "dan"
    ]);
  });
});

describe("isCheckable", () => {
  it("ignores acronyms, mixed-case names, and single letters", () => {
    expect(isCheckable("LPPM")).toBe(false);
    expect(isCheckable("TikZ")).toBe(false);
    expect(isCheckable("a")).toBe(false);
    expect(isCheckable("Penelitian")).toBe(true);
    expect(isCheckable("anak-anak")).toBe(true);
  });

  it("skips identifiers glued to digits or underscores", () => {
    expect(words("nilai x1 dan var_nama benar", "plain")).toEqual(["nilai", "dan", "benar"]);
  });
});
