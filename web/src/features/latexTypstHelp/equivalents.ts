// LaTeX → Typst equivalence table for the Naskah FSTI editor help panel.
// Snippets are language-neutral; notes are localized inline (Indonesian and
// English; other locales fall back to English).

export type LatexTypstCategory =
  | "document"
  | "structure"
  | "text"
  | "lists"
  | "math"
  | "figures"
  | "references";

export type LatexTypstEquivalent = {
  category: LatexTypstCategory;
  latex: string;
  typst: string;
  note: { id: string; en: string };
};

export const LATEX_TYPST_CATEGORIES: readonly LatexTypstCategory[] = [
  "document",
  "structure",
  "text",
  "lists",
  "math",
  "figures",
  "references"
];

const raw = String.raw;

export const LATEX_TYPST_EQUIVALENTS: readonly LatexTypstEquivalent[] = [
  // Document setup
  {
    category: "document",
    latex: raw`\documentclass[a4paper]{article}`,
    typst: `#set page(paper: "a4")`,
    note: { id: "Ukuran kertas", en: "Paper size" }
  },
  {
    category: "document",
    latex: raw`\usepackage[margin=2.5cm]{geometry}`,
    typst: `#set page(margin: 2.5cm)`,
    note: { id: "Margin halaman", en: "Page margins" }
  },
  {
    category: "document",
    latex: raw`\usepackage[indonesian]{babel}`,
    typst: `#set text(lang: "id")`,
    note: { id: "Bahasa dokumen (tanda hubung, label)", en: "Document language (hyphenation, labels)" }
  },
  {
    category: "document",
    latex: raw`\usepackage{lmodern} \fontsize{12pt}{14pt}`,
    typst: `#set text(font: "New Computer Modern", size: 12pt)`,
    note: { id: "Font dan ukuran huruf (font harus tersedia di proyek)", en: "Font family and size (the font must be available)" }
  },
  {
    category: "document",
    latex: raw`\setlength{\parindent}{1cm}`,
    typst: `#set par(first-line-indent: 1cm, justify: true)`,
    note: { id: "Indentasi paragraf dan rata kiri-kanan", en: "Paragraph indent and justification" }
  },
  {
    category: "document",
    latex: raw`\linespread{1.5}`,
    typst: `#set par(leading: 1em)`,
    note: { id: "Jarak antarbaris (kira-kira 1,5 spasi)", en: "Line spacing (about 1.5)" }
  },
  {
    category: "document",
    latex: raw`\pagenumbering{arabic}`,
    typst: `#set page(numbering: "1")`,
    note: { id: "Nomor halaman", en: "Page numbers" }
  },
  {
    category: "document",
    latex: raw`\input{bab1}`,
    typst: `#include "bab1.typ"`,
    note: { id: "Menyisipkan berkas lain", en: "Include another file" }
  },
  {
    category: "document",
    latex: raw`\newcommand{\R}{\mathbb{R}}`,
    typst: `#let R = $bb(R)$`,
    note: { id: "Perintah/makro sendiri", en: "Custom command or macro" }
  },
  {
    category: "document",
    latex: raw`% komentar`,
    typst: `// komentar`,
    note: { id: "Komentar satu baris; /* ... */ untuk blok", en: "Line comment; /* ... */ for blocks" }
  },
  // Structure
  {
    category: "structure",
    latex: raw`\section{Pendahuluan}`,
    typst: `= Pendahuluan`,
    note: { id: "Bab/bagian", en: "Section" }
  },
  {
    category: "structure",
    latex: raw`\subsection{Latar Belakang}`,
    typst: `== Latar Belakang`,
    note: { id: "Subbagian (=== untuk tingkat berikutnya)", en: "Subsection (=== for the next level)" }
  },
  {
    category: "structure",
    latex: raw`\section*{Kata Pengantar}`,
    typst: `#heading(numbering: none)[Kata Pengantar]`,
    note: { id: "Judul tanpa nomor", en: "Unnumbered heading" }
  },
  {
    category: "structure",
    latex: raw`\setcounter{secnumdepth}{3}`,
    typst: `#set heading(numbering: "1.1")`,
    note: { id: "Penomoran judul", en: "Heading numbering" }
  },
  {
    category: "structure",
    latex: raw`\tableofcontents`,
    typst: `#outline()`,
    note: { id: "Daftar isi", en: "Table of contents" }
  },
  {
    category: "structure",
    latex: raw`\listoffigures`,
    typst: `#outline(target: figure.where(kind: image))`,
    note: { id: "Daftar gambar (kind: table untuk tabel)", en: "List of figures (kind: table for tables)" }
  },
  {
    category: "structure",
    latex: raw`\newpage`,
    typst: `#pagebreak()`,
    note: { id: "Halaman baru", en: "Page break" }
  },
  {
    category: "structure",
    latex: raw`\title{Judul} \author{Nama} \maketitle`,
    typst: `#align(center)[#text(16pt)[*Judul*] \\ Nama]`,
    note: { id: "Halaman judul sederhana", en: "Simple title block" }
  },
  // Text
  {
    category: "text",
    latex: raw`\textbf{tebal}`,
    typst: `*tebal*`,
    note: { id: "Huruf tebal", en: "Bold" }
  },
  {
    category: "text",
    latex: raw`\textit{miring}  \emph{miring}`,
    typst: `_miring_`,
    note: { id: "Huruf miring", en: "Italic" }
  },
  {
    category: "text",
    latex: raw`\underline{garis}`,
    typst: `#underline[garis]`,
    note: { id: "Garis bawah", en: "Underline" }
  },
  {
    category: "text",
    latex: raw`\texttt{kode}`,
    typst: "`kode`",
    note: { id: "Teks monospace", en: "Monospace text" }
  },
  {
    category: "text",
    latex: raw`\begin{verbatim} ... \end{verbatim}`,
    typst: "```python\nprint(1)\n```",
    note: { id: "Blok kode dengan penyorotan sintaks", en: "Code block with syntax highlighting" }
  },
  {
    category: "text",
    latex: raw`\footnote{Catatan.}`,
    typst: `#footnote[Catatan.]`,
    note: { id: "Catatan kaki", en: "Footnote" }
  },
  {
    category: "text",
    latex: raw`\href{https://itk.ac.id}{ITK}`,
    typst: `#link("https://itk.ac.id")[ITK]`,
    note: { id: "Tautan", en: "Hyperlink" }
  },
  {
    category: "text",
    latex: raw`baris satu \\ baris dua`,
    typst: raw`baris satu \ baris dua`,
    note: { id: "Pindah baris (paragraf baru: baris kosong)", en: "Line break (new paragraph: blank line)" }
  },
  {
    category: "text",
    latex: raw`\begin{center} ... \end{center}`,
    typst: `#align(center)[...]`,
    note: { id: "Rata tengah", en: "Centered content" }
  },
  {
    category: "text",
    latex: raw`\vspace{1cm}  \hfill`,
    typst: `#v(1cm)  #h(1fr)`,
    note: { id: "Spasi vertikal / pendorong horizontal", en: "Vertical space / horizontal fill" }
  },
  // Lists
  {
    category: "lists",
    latex: raw`\begin{itemize} \item Satu \end{itemize}`,
    typst: `- Satu`,
    note: { id: "Daftar berpoin", en: "Bullet list" }
  },
  {
    category: "lists",
    latex: raw`\begin{enumerate} \item Satu \end{enumerate}`,
    typst: `+ Satu`,
    note: { id: "Daftar bernomor", en: "Numbered list" }
  },
  {
    category: "lists",
    latex: raw`\begin{description} \item[Istilah] Arti \end{description}`,
    typst: `/ Istilah: Arti`,
    note: { id: "Daftar istilah", en: "Term list" }
  },
  // Math
  {
    category: "math",
    latex: raw`$x^2 + y_1$`,
    typst: `$x^2 + y_1$`,
    note: { id: "Matematika dalam baris", en: "Inline math" }
  },
  {
    category: "math",
    latex: raw`\[ E = mc^2 \]`,
    typst: `$ E = m c^2 $`,
    note: { id: "Persamaan terpisah: beri spasi di dalam $ $", en: "Display math: add spaces inside $ $" }
  },
  {
    category: "math",
    latex: raw`\frac{a}{b}`,
    typst: `a/b  frac(a, b)`,
    note: { id: "Pecahan", en: "Fraction" }
  },
  {
    category: "math",
    latex: raw`\sqrt{x}  \sqrt[3]{x}`,
    typst: `sqrt(x)  root(3, x)`,
    note: { id: "Akar", en: "Roots" }
  },
  {
    category: "math",
    latex: raw`\sum_{i=1}^{n} \int_0^1`,
    typst: `sum_(i=1)^n integral_0^1`,
    note: { id: "Sigma dan integral", en: "Sums and integrals" }
  },
  {
    category: "math",
    latex: raw`\alpha, \beta, \infty`,
    typst: `alpha, beta, infinity`,
    note: { id: "Simbol: tulis namanya tanpa \\", en: "Symbols: write the name without \\" }
  },
  {
    category: "math",
    latex: raw`\leq \geq \neq \to`,
    typst: `<= >= != ->`,
    note: { id: "Relasi dan panah", en: "Relations and arrows" }
  },
  {
    category: "math",
    latex: raw`\mathbb{R}  \mathbf{v}  \mathrm{d}x`,
    typst: `RR  bold(v)  upright(d) x`,
    note: { id: "Gaya huruf matematika", en: "Math font styles" }
  },
  {
    category: "math",
    latex: raw`\text{jika } x > 0`,
    typst: `"jika " x > 0`,
    note: { id: "Teks biasa di dalam rumus", en: "Plain text inside math" }
  },
  {
    category: "math",
    latex: raw`\begin{pmatrix} a & b \\ c & d \end{pmatrix}`,
    typst: `mat(a, b; c, d)`,
    note: { id: "Matriks", en: "Matrix" }
  },
  {
    category: "math",
    latex: raw`\begin{cases} 1 & x>0 \\ 0 & \text{lainnya} \end{cases}`,
    typst: `cases(1 & x > 0, 0 & "lainnya")`,
    note: { id: "Fungsi bercabang", en: "Piecewise cases" }
  },
  {
    category: "math",
    latex: raw`\begin{equation} ... \label{eq:a} \end{equation}`,
    typst: `#set math.equation(numbering: "(1)")\n$ ... $ <eq-a>`,
    note: { id: "Persamaan bernomor dengan label", en: "Numbered equation with a label" }
  },
  // Figures and tables
  {
    category: "figures",
    latex: raw`\includegraphics[width=0.7\textwidth]{img.png}`,
    typst: `#image("img.png", width: 70%)`,
    note: { id: "Gambar", en: "Image" }
  },
  {
    category: "figures",
    latex: raw`\begin{figure} ... \caption{Hasil} \label{fig:a} \end{figure}`,
    typst: `#figure(image("img.png"), caption: [Hasil]) <fig-a>`,
    note: { id: "Gambar dengan keterangan dan label", en: "Figure with caption and label" }
  },
  {
    category: "figures",
    latex: raw`\begin{tabular}{|l|c|} A & B \\ \end{tabular}`,
    typst: `#table(columns: 2, [A], [B])`,
    note: { id: "Tabel", en: "Table" }
  },
  {
    category: "figures",
    latex: raw`\begin{table} ... \caption{Data} \end{table}`,
    typst: `#figure(table(columns: 2, [A], [B]), caption: [Data])`,
    note: { id: "Tabel dengan keterangan", en: "Table with caption" }
  },
  {
    category: "figures",
    latex: raw`\multicolumn{2}{c}{Judul}`,
    typst: `table.cell(colspan: 2)[Judul]`,
    note: { id: "Sel gabungan (rowspan untuk baris)", en: "Merged cell (rowspan for rows)" }
  },
  // References
  {
    category: "references",
    latex: raw`\ref{fig:a}  \eqref{eq:a}`,
    typst: `@fig-a  @eq-a`,
    note: { id: "Rujukan silang ke label", en: "Cross-reference a label" }
  },
  {
    category: "references",
    latex: raw`\cite{knuth1984}`,
    typst: `@knuth1984`,
    note: { id: "Sitasi (atau #cite(<knuth1984>))", en: "Citation (or #cite(<knuth1984>))" }
  },
  {
    category: "references",
    latex: raw`\bibliographystyle{apalike} \bibliography{ref}`,
    typst: `#bibliography("ref.bib", style: "apa")`,
    note: { id: "Daftar pustaka dari BibTeX; gaya: apa, ieee, …", en: "Bibliography from BibTeX; styles: apa, ieee, …" }
  }
];

export function filterLatexTypstEquivalents(
  entries: readonly LatexTypstEquivalent[],
  query: string,
  noteLocale: "id" | "en"
) {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  return entries.filter((entry) =>
    [entry.latex, entry.typst, entry.note[noteLocale], entry.note.en]
      .join("\n")
      .toLowerCase()
      .includes(needle)
  );
}
