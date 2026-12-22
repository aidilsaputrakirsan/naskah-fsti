## Browser LaTeX preview

Community deployments can optionally enable LaTeX projects. Live compilation runs in a persistent browser worker using the project's selected pdfTeX or XeTeX engine. Required TeX Live files are fetched through the service and cached on demand, so the first compilation that imports a new package is usually slower.

Use XeTeX when the document depends on modern font selection. Use pdfTeX for conventional packages that expect the classic engine.

In Naskah FSTI one compilation may run for up to 15 minutes. It runs on your own device, so its duration depends on that device. For long books or reports with many TikZ/pgfplots figures:

- Put each chapter in its own file with `\include{chapter1}`, and while writing add `\includeonly{chapter3}` to the preamble so only the chapter you are working on is compiled. Remove it before downloading the final PDF.
- Choose pdfTeX when the document does not use `fontspec`; it is usually faster than XeTeX.
- Turn finished TikZ/pgfplots figures into separate PDFs and insert them with `\includegraphics`. `\tikzexternalize` is unavailable because compilation never runs system commands.
- The `draft` class option (for example `\documentclass[12pt,draft]{book}`) replaces images with boxes to keep the preview light.

## Jump between source and PDF

Click a line in the editor to scroll the preview to that line's position in the PDF. Click text in the preview to open its source file and line, including chapters loaded with `\input` or `\include`. These position markers (SyncTeX) are produced by every compile, so after editing, wait for the preview to refresh to keep jumps accurate. Text produced by packages or the document class, such as page numbers, has no source line in the project, so clicks on it are ignored.

## Native background PDF build

For a signed-in user, when the deployment provides compatible processing capacity, the preview toolbar also offers **Build PDF in background**. This explicit action captures an immutable project snapshot, runs native TeX Live 2026 with `latexmk` in an isolated worker, and publishes the result in **Tasks**. The task continues if you navigate away or close the browser.

If the worker is temporarily offline, the action can queue a bounded build. If no compatible worker is configured, only the background action is unavailable; browser preview and local PDF download continue normally. After signing in, see **Background tasks and task center** in Help for snapshot, cancellation, access, and retention behavior.

## Citations

While you type `\cite{` (also `\citep{`, `\citet{`, `\parencite{`, `\textcite{`, and similar commands), the editor lists references from every `.bib` file in the project. Type part of a key, an author name, or a word from the title to filter the list, then press Enter. After a comma the list opens again for the next reference, without the ones already cited. `.bib` files synced from Zotero are included automatically.

## Compatibility and output

The browser runtime covers common document workflows but is not a full desktop TeX Live installation. Shell escape and host programs are unavailable. The native worker provides a broader pinned TeX Live environment and trusted helper programs, but it is still sandboxed and does not provide unrestricted shell or filesystem access.

Browser and native builds use independent runtime, package, font, and sandbox contracts, so their PDFs can differ. For publication-critical output, use the native background result when it matches the required workflow, then apply any additional verification required by your organization.
