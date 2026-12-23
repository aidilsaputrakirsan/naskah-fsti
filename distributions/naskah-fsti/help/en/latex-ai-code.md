## Why code from AI tools often fails

AI tools such as ChatGPT, Gemini, or Claude usually write LaTeX for a computer with a full TeX Live installation and system fonts. Naskah compiles LaTeX directly in the browser with XeLaTeX or pdfLaTeX, so some things are not available:

- fonts installed on your computer, such as Times New Roman, Arial, or Calibri;
- LuaLaTeX-only features, such as the babel option `bidi=basic`, `\directlua`, or the `luacode` package;
- packages that run external programs (shell escape), such as `minted`.

When compilation fails for one of these reasons, the preview panel shows a hint with replacement code you can copy.

## Ready-to-paste prompt for AI tools

Paste the following text into the AI tool **before** asking for LaTeX code, so the result works in Naskah straight away:

```text
This LaTeX code will be compiled with XeLaTeX in a browser (TeX Live 2026, no system fonts, no shell escape). Follow these rules:
1. Do not load fonts by system name such as \setmainfont{Times New Roman}. Use TeX Live file names, for example:
   \setmainfont{texgyretermes}[Extension=.otf, UprightFont=*-regular, BoldFont=*-bold, ItalicFont=*-italic, BoldItalicFont=*-bolditalic]
2. Do not use LuaLaTeX-only features (\directlua, luacode, the babel option bidi=basic).
3. Do not use packages that need shell escape (minted, svg, gnuplottex); use listings for source code.
4. Use babel with the indonesian language for documents written in Indonesian.
5. Refer to images with relative paths, for example \includegraphics{gambar/logo.png}.
6. For the bibliography use BibTeX (natbib or \bibliographystyle) or biblatex with backend=bibtex. Biber is not available.
```

If an error remains, copy the error message from the preview panel into the same AI conversation and mention again that compilation uses XeLaTeX in the browser.

## Common font substitutes

Load fonts by **file name** with this pattern, then change the base name according to the table:

```latex
\setmainfont{texgyretermes}[
  Extension      = .otf,
  UprightFont    = *-regular,
  BoldFont       = *-bold,
  ItalicFont     = *-italic,
  BoldItalicFont = *-bolditalic
]
```

| Requested font | TeX Live substitute | Base name | Extension and suffix |
|---|---|---|---|
| Times New Roman | TeX Gyre Termes | `texgyretermes` | `.otf`, `*-regular` |
| Arial, Helvetica | TeX Gyre Heros | `texgyreheros` | `.otf`, `*-regular` |
| Palatino, Book Antiqua | TeX Gyre Pagella | `texgyrepagella` | `.otf`, `*-regular` |
| Courier New (`\setmonofont`) | TeX Gyre Cursor | `texgyrecursor` | `.otf`, `*-regular` |
| Calibri | Carlito (same metrics) | `Carlito` | `.ttf`, `*-Regular` |
| Cambria | Caladea (same metrics) | `Caladea` | `.ttf`, `*-Regular` |
| Noto Serif / Noto Sans | Noto | `NotoSerif` / `NotoSans` | `.ttf`, `*-Regular` |
| Garamond | EB Garamond | `EBGaramond` | `.otf`, `*-Regular` |

For capitalized suffixes (`*-Regular`), also write `*-Bold`, `*-Italic`, and `*-BoldItalic`.

You can upload fonts that are not in the table. Download freely licensed font files (for example from Google Fonts), upload the four variants (regular, bold, italic, bold italic) to a `fonts` folder in the project, then add `Path = fonts/,` at the start of the `\setmainfont` options. Make sure the file names after the asterisk match the uploaded files.

## Other frequent errors

- **`File ... .sty` or `.cls` not found**: the package or class is not part of TeX Live. If it comes from a journal or institution template, upload the `.sty`/`.cls` file to the project root.
- **`File ... .png not found`** or **`Unable to load picture`**: the image is not uploaded, is in another folder, or its name differs in upper and lower case (`Logo.PNG` is not `logo.png`).
- **`Undefined control sequence`**: an unknown command. Usually its package is not loaded in the preamble or the command is misspelled.

The first compilation after using a new package or font can take longer, because the TeX Live files are downloaded first and then cached in the browser.
