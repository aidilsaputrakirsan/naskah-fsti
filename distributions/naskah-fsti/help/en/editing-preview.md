## Edit source

Select a text file in **Files** and edit it in the center pane. Typst syntax highlighting, undo/redo, search, and standard operating-system shortcuts are provided by the editor.

Remote collaborator changes are merged into the active document. Presence indicators show who is currently connected.

## Format toolbar

LaTeX and Typst files have a format toolbar above the editor: undo/redo, heading style, **bold** (Ctrl/⌘+B), *italic* (Ctrl/⌘+I), inline and display math, symbols, link, cross-reference, citation, a comment on the cursor line, figure, table, bulleted/numbered lists, and find and replace. The toolbar only writes ordinary source code, so the result is the same as typing it and can be undone.

- **Heading style** follows the cursor line. LaTeX offers Chapter (only for `report`/`book` classes), Section, Subsection, Subsubsection, and Paragraph; Typst offers Heading 1 to 4.
- **Bold/italic** wrap the selected text; click again to remove the markup.
- **Figure** lists the images in the project. Pick one to insert a complete `figure` with caption and label, or insert the template and change the file name later.
- **Table** opens a size grid; point at the number of rows and columns and click.
- **Citation** inserts `\cite{}` and opens the reference search from the `.bib` files.

The toolbar is hidden while an old revision is open or when you can only read the project.

## Visual mode (Beta)

For LaTeX files, the **Code | Visual** switch at the left of the toolbar changes how the document is drawn. Visual mode hides the commands it knows: headings appear large, `\textbf{}` appears bold, math is rendered, `\cite{}` and `\ref{}` become small chips, `\item` becomes a bullet or number, and the preamble is folded. As soon as the cursor touches one of them, its code comes back for editing. While you edit display math, a preview appears below it.

The file stays plain LaTeX, so collaboration, suggestion mode, comments, and history work as in Code mode. Commands it does not know yet (such as `figure` and `tabular`) stay visible as code. The choice is saved in this browser; Code mode remains the default.

## Math symbols

The **Symbols** button (Σ) in the format toolbar opens a palette for Typst and LaTeX files: Greek letters, operators, relations, arrows, and more. Search by name (such as `alpha` or `leq`) or pick a category, then click a symbol to insert its code at the cursor. The palette stays open so you can insert several symbols in a row; press Esc to close it.

In LaTeX the palette inserts a command such as `\alpha`; place it inside math mode such as `$...$`. In Typst, a symbol inserted outside `$...$` is wrapped in math mode automatically.

## Spell check

While you type in `.tex`, `.typ`, `.md`, or `.txt` files, unknown words get a wavy red underline shortly after you stop typing. The word you are typing is not marked until the cursor moves away. LaTeX commands, math, citations, labels, references, Typst code, web addresses, comments, and the preamble are not checked.

Right-click an underlined word to pick a suggestion, **Add to dictionary** so it is no longer marked, or **Ignore** it for this session. Corrections are recorded like normal typing, including in suggestion mode.

The **Spelling** button above the editor turns checking on or off, chooses the dictionary (Indonesian + English, Indonesian only, or English only), and removes words from your personal dictionary. Settings and the personal dictionary are stored in the browser you use. The Indonesian dictionary comes from the hunspell-id project (LibreOffice), whose word list is checked against KBBI, and the English dictionary uses American spelling. Both download once on first use and then run on your device without sending text to the server.

## Outline and word count

The **Outline** section under the file list shows every chapter and section heading in the document: `\part`, `\chapter`, `\section` down to `\paragraph` in LaTeX, or `=`, `==`, and so on in Typst. Headings from files loaded with `\input`, `\include`, `\import`, or `#include` appear in reading order. Click a heading to open its file at that line. Click **Outline** to collapse or expand it; the browser remembers your choice.

Next to it is an approximate word count for the whole document, including headings and included files. Math, code, commands, labels, and references are not counted, so the number can differ slightly from other counters. When the open file is not yet included from the main file, such as a new draft chapter, the outline and word count cover that file only.

## Read the preview

The default canvas renderer is optimized for the live editing loop. Use the preview toolbar to fit the whole page, fit the page width, zoom, or generate and download a PDF in the browser.

Some project types may also expose an explicit background-build control after sign-in. That durable task uses a fixed server-accepted snapshot and appears in **Tasks**; it does not replace the live browser preview or automatically include edits made after submission.

Clicking supported source content can reveal the corresponding preview location. Clicking mapped preview content can return to its source position.

## Resolve errors

Compilation diagnostics identify the file and source location when available. Fix the first error before chasing later messages: one syntax error can produce several downstream diagnostics.

Package and compiler downloads are cached by the browser. The first compilation on a device is therefore slower than later edits.

Coming from LaTeX? Open the **LaTeX → Typst** panel in the editor.

- **Convert** tab: paste a formula or a LaTeX snippet and the Typst result appears right away. Click **Insert at cursor** to add it to the open `.typ` file (in suggesting mode the insertion becomes a suggestion), or **Copy result**. Math is converted fully; outside math only common commands are translated: headings, bold/italic, citations, references, labels, lists, footnotes, links and images. Other commands or environments, such as your own macros or TikZ, are kept as written and flagged.
- **Equivalents** tab: common LaTeX commands with their Typst equivalents.

Conversion runs in your browser; pasted text is not sent to the server.
