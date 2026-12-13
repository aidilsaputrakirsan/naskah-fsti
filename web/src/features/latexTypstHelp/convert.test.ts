import { describe, expect, it } from "vitest";
import { convertLatexToTypst } from "@/features/latexTypstHelp/convert";

describe("convertLatexToTypst", () => {
  it("treats a bare formula as display math", () => {
    const result = convertLatexToTypst("\\sum_{i=1}^{n} \\frac{x_i}{n}");
    expect(result.mathOnly).toBe(true);
    expect(result.output).toBe("$ sum_(i = 1)^n (x_i)/n $");
    expect(result.warnings).toEqual([]);
  });

  it("converts inline and display math inside text", () => {
    const result = convertLatexToTypst("Nilai $\\alpha \\leq 0.05$ dipakai.\n\\[ \\sqrt{x^2+1} \\]");
    expect(result.output).toBe("Nilai $alpha <= 0.05$ dipakai.\n$ sqrt(x^2 + 1) $");
  });

  it("keeps equation labels and turns references into Typst references", () => {
    const result = convertLatexToTypst(
      "\\begin{equation}\\label{eq:energi} E = mc^2 \\end{equation}\nLihat \\eqref{eq:energi}."
    );
    expect(result.output).toBe("$ E = m c^2 $ <eq:energi>\nLihat @eq:energi.");
  });

  it("converts headings, emphasis, citations and footnotes", () => {
    const result = convertLatexToTypst(
      "\\section{Pendahuluan}\nPenelitian \\textbf{ini} memakai \\emph{sensor} murah~\\cite{smith2020,lee2021}.\\footnote{Lihat \\url{https://itk.ac.id}.}"
    );
    expect(result.output).toBe(
      "= Pendahuluan\nPenelitian *ini* memakai _sensor_ murah~@smith2020 @lee2021.#footnote[Lihat #link(\"https://itk.ac.id\").]"
    );
    expect(result.warnings).toEqual([]);
  });

  it("converts nested lists", () => {
    const result = convertLatexToTypst(
      "\\begin{itemize}\n\\item Satu\n\\item Dua\n\\begin{enumerate}\n\\item Dua A\n\\end{enumerate}\n\\end{itemize}"
    );
    expect(result.output).toBe("- Satu\n- Dua\n  + Dua A");
  });

  it("converts aligned equations", () => {
    const result = convertLatexToTypst("\\begin{align*} a &= b + c \\\\ d &= e \\end{align*}");
    expect(result.output).toBe("$ a &= b + c \\ d &= e $");
  });

  it("escapes characters that are markup in Typst", () => {
    const result = convertLatexToTypst("Harga 10\\% * 2 \\& email user@itk, \\#1 dan ``kutip''");
    expect(result.output).toBe("Harga 10% \\* 2 & email user\\@itk, \\#1 dan \"kutip\"");
  });

  it("turns comments into Typst comments", () => {
    const result = convertLatexToTypst("Teks % catatan penulis\nlanjut");
    expect(result.output).toBe("Teks // catatan penulis\nlanjut");
  });

  it("keeps unknown commands and environments and reports them", () => {
    const result = convertLatexToTypst(
      "Lihat \\myMacro{x} dan\n\\begin{tikzpicture}\\draw (0,0);\\end{tikzpicture}"
    );
    expect(result.output).toContain("\\myMacro{x}");
    expect(result.output).toContain("\\begin{tikzpicture}\\draw (0,0);\\end{tikzpicture}");
    expect(result.warnings).toEqual([
      { kind: "unknownCommand", command: "\\myMacro" },
      { kind: "unknownEnvironment", environment: "tikzpicture" }
    ]);
  });

  it("reports unknown math commands but still converts the rest", () => {
    const result = convertLatexToTypst("$\\myop{x} + \\beta$");
    expect(result.output).toContain("beta");
    expect(result.warnings).toEqual([{ kind: "unknownCommand", command: "\\myop" }]);
  });

  it("keeps broken math as a comment and reports it", () => {
    const result = convertLatexToTypst("\\frac{1}{");
    expect(result.output).toBe("$ /* \\frac{1}{ */ $");
    expect(result.warnings[0]?.kind).toBe("mathError");
  });

  it("converts images and warns that size options were dropped", () => {
    const result = convertLatexToTypst("\\includegraphics[width=0.5\\textwidth]{gambar/alat.png}");
    expect(result.output).toBe('#image("gambar/alat.png")');
    expect(result.warnings).toEqual([{ kind: "imageOptions" }]);
  });

  it("returns nothing for empty input", () => {
    expect(convertLatexToTypst("  \n ")).toEqual({ output: "", warnings: [], mathOnly: false });
  });
});
