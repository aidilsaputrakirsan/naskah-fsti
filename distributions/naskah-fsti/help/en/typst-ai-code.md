## Why Typst code from AI tools often fails

Typst moves quickly, while AI tools such as ChatGPT, Gemini, or Claude learned largely from older Typst examples. Naskah runs **Typst 0.15** in the browser, so AI code often trips over:

- old functions that have been removed, such as `locate(loc => ...)`, `style(s => ...)`, or `pattern(...)` (now `context` and `tiling`);
- fonts that are not available, such as Times New Roman or Arial; Typst only warns and silently uses another font;
- Typst Universe packages with made-up version numbers or an old API;
- image or bibliography paths that do not match the files in the project.

## Ready-to-paste prompt for AI tools

Paste the following text into the AI tool **before** asking for Typst code, so the result works in Naskah straight away:

```text
This Typst code will be compiled with Typst 0.15 in a browser. Follow these rules:
1. Use current Typst syntax. Do not use removed functions such as locate(loc => ...), style(s => ...), or pattern(...); use context and tiling.
2. Only these fonts are available: Liberation Serif (for Times New Roman), Liberation Sans (for Arial), Libertinus Serif, New Computer Modern, and DejaVu Sans Mono. Do not use other fonts.
3. Typst Universe packages are allowed with a full version that really exists, for example #import "@preview/cetz:0.4.2": *. If unsure, work without packages.
4. For documents in Indonesian use #set text(lang: "id").
5. Refer to images and bibliographies with relative paths, for example #image("images/logo.png") and #bibliography("references.bib").
6. Write one complete main.typ file that compiles as is.
```

If an error remains, copy the error message from the preview panel into the same AI conversation and mention again that compilation uses Typst 0.15.

## Faster: start from a template

For documents with an official format, such as a final project, an LPPM proposal, or a practicum module, create the project from the **Gallery** first. Then ask the AI for the **chapter content** only, not the document format. The template's cover, approval page, and layout stay intact, and the AI's text goes into the matching section.

## Font substitutes

| Requested font | Use in Typst |
|---|---|
| Times New Roman | `"Liberation Serif"` (same metrics) |
| Arial, Helvetica | `"Liberation Sans"` (same metrics) |
| Computer Modern (LaTeX look) | `"New Computer Modern"` |
| Courier New, Consolas | `"DejaVu Sans Mono"` |

```typst
#set text(font: "Liberation Serif", size: 12pt, lang: "id")
```

You can upload other fonts yourself: add freely licensed `.ttf` or `.otf` files (for example from Google Fonts) to the project and use their family name.

## Common errors

- **`unknown variable: locate`**, **`unknown variable: style`**, or **`only element functions can be used as selectors`**: the code uses old syntax. Replace it with `context`, for example `#context counter(page).display()`.
- **`unknown variable: pattern`**: replace `pattern` with `tiling`.
- **Warning `unknown font family`**: the font is not available. Use the substitute table above.
- **`package not found`** or the package fails to load: the package name or version is wrong. Check the versions listed on Typst Universe.
- **`file not found`**: the image or `.bib` file has not been uploaded, sits in another folder, or differs in upper and lower case.
