## Edit source

Select a text file in **Files** and edit it in the center pane. Typst syntax highlighting, undo/redo, search, and standard operating-system shortcuts are provided by the editor.

Remote collaborator changes are merged into the active document. Presence indicators show who is currently connected.

## Math symbols

The **Symbols** button above the editor opens a palette for Typst and LaTeX files: Greek letters, operators, relations, arrows, and more. Search by name (such as `alpha` or `leq`) or pick a category, then click a symbol to insert its code at the cursor. The palette stays open so you can insert several symbols in a row; press Esc to close it.

In LaTeX the palette inserts a command such as `\alpha`; place it inside math mode such as `$...$`. In Typst, a symbol inserted outside `$...$` is wrapped in math mode automatically.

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
