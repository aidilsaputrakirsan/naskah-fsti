import { describe, expect, it } from "vitest";
import {
  cleanLatexTitle,
  cleanTypstTitle,
  countWords,
  documentStats,
  stripLatexComments
} from "./outline";

const thesis = {
  "main.tex": [
    "\\documentclass{report}", //            1
    "\\input{preamble}", //                  2
    "\\begin{document}", //                  3
    "\\chapter{Pendahuluan}\\label{bab:1}", // 4
    "Latar belakang penelitian ini.", //     5
    "% \\section{Bagian yang dikomentari}", // 6
    "\\include{bab/bab2}", //                7
    "\\section*[Pendek]{Penutup \\textbf{akhir}}", // 8
    "Rumus $E = mc^2$ tidak dihitung \\cite{knuth}.", // 9
    "\\end{document}", //                    10
    "\\section{Setelah dokumen}" //          11
  ].join("\n"),
  "preamble.tex": "\\usepackage{indentfirst}\n\\section{Bukan bab}\n",
  "bab/bab2.tex": [
    "\\chapter{Tinjauan Pustaka}", //        1
    "\\section{Teori}", //                   2
    "Teori pertama.", //                     3
    "\\begin{equation}", //                  4
    "  a + b = c", //                        5
    "\\end{equation}", //                    6
    "\\subsection{Rincian 50\\% data}" //    7
  ].join("\n"),
  "draft.tex": "\\section{Draf}\nKata satu dua.\n"
};

describe("LaTeX outline", () => {
  it("follows \\include in reading order and skips comments, preamble, and trailer", () => {
    const stats = documentStats(thesis, "main.tex", "main.tex");
    expect(stats.items).toEqual([
      { level: 1, title: "Pendahuluan", path: "main.tex", line: 4 },
      { level: 1, title: "Tinjauan Pustaka", path: "bab/bab2.tex", line: 1 },
      { level: 2, title: "Teori", path: "bab/bab2.tex", line: 2 },
      { level: 3, title: "Rincian 50% data", path: "bab/bab2.tex", line: 7 },
      { level: 2, title: "Penutup akhir", path: "main.tex", line: 8 }
    ]);
    expect(stats.files).toEqual(["main.tex", "bab/bab2.tex"]);
  });

  it("counts prose words without math, citations, or commands", () => {
    // Pendahuluan(1) Latar belakang penelitian ini(4) | Tinjauan Pustaka(2)
    // Teori(1) Teori pertama(2) Rincian 50 data(3) | Penutup akhir(2)
    // Rumus tidak dihitung(3)
    expect(documentStats(thesis, "main.tex", "main.tex").words).toBe(18);
  });

  it("falls back to the open file when it is not part of the document", () => {
    const stats = documentStats(thesis, "main.tex", "draft.tex");
    expect(stats.items).toEqual([{ level: 2, title: "Draf", path: "draft.tex", line: 1 }]);
    expect(stats.words).toBe(4);
    expect(stats.scope).toBe("file");
  });

  it("survives include cycles and missing files", () => {
    const stats = documentStats(
      { "a.tex": "\\section{A}\\input{b}\\input{hilang}", "b.tex": "\\section{B}\\input{a}" },
      "a.tex",
      "a.tex"
    );
    expect(stats.items.map((item) => item.title)).toEqual(["A", "B"]);
  });

  it("resolves \\import and \\subimport", () => {
    const stats = documentStats(
      {
        "main.tex": "\\import{bab/}{satu}",
        "bab/satu.tex": "\\section{Satu}\\subimport{sub/}{dua}",
        "bab/sub/dua.tex": "\\section{Dua}"
      },
      "main.tex",
      "main.tex"
    );
    expect(stats.items.map((item) => item.title)).toEqual(["Satu", "Dua"]);
  });

  it("strips comments but keeps escaped percent signs", () => {
    expect(stripLatexComments("50\\% naik % catatan\nbaris")).toBe("50\\% naik \nbaris");
    expect(stripLatexComments("akhir\\\\% komentar")).toBe("akhir\\\\");
  });

  it("cleans heading markup", () => {
    expect(cleanLatexTitle("Metode \\emph{Penelitian}\\label{sec:m}")).toBe("Metode Penelitian");
    expect(cleanLatexTitle("Data~\\& Hasil\\\\Baru")).toBe("Data & Hasil Baru");
  });
});

describe("Typst outline", () => {
  const docs = {
    "main.typ": [
      '#set page(paper: "a4")', //            1
      "= Pendahuluan <intro>", //             2
      "Ini teks *penting* dengan $x^2$ rumus.", // 3
      '#include "bab/dua.typ"', //            4
      "== Penutup", //                        5
      "```", //                               6
      "= bukan judul", //                     7
      "```", //                               8
      "// = komentar" //                      9
    ].join("\n"),
    "bab/dua.typ": '= Bab Dua\n#figure(image("a.png"), caption: [Gambar satu])\n=== Detail #emph[kecil]\n'
  };

  it("follows #include and ignores raw blocks and comments", () => {
    const stats = documentStats(docs, "main.typ", "main.typ");
    expect(stats.items).toEqual([
      { level: 1, title: "Pendahuluan", path: "main.typ", line: 2 },
      { level: 1, title: "Bab Dua", path: "bab/dua.typ", line: 1 },
      { level: 3, title: "Detail kecil", path: "bab/dua.typ", line: 3 },
      { level: 2, title: "Penutup", path: "main.typ", line: 5 }
    ]);
  });

  it("counts prose words", () => {
    // Pendahuluan(1) Ini teks penting dengan rumus(5) | Bab Dua(2)
    // Gambar satu(2) Detail kecil(2) | Penutup(1)
    expect(documentStats(docs, "main.typ", "main.typ").words).toBe(13);
  });

  it("cleans heading markup", () => {
    expect(cleanTypstTitle("Hasil *Utama* <sec:hasil>")).toBe("Hasil Utama");
  });
});

describe("countWords", () => {
  it("counts Indonesian words, numbers, and hyphenated words once", () => {
    expect(countWords("Anak-anak membaca 3 buku, ya.")).toBe(5);
    expect(countWords("")).toBe(0);
  });

  it("returns nothing for non-source files", () => {
    expect(documentStats({ "a.bib": "@book{x}" }, "a.bib", "a.bib")).toEqual({ items: [], words: 0, files: [], scope: "document" });
  });
});
