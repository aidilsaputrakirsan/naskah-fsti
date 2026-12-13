## LPPM ITK research templates

The template gallery has three research documents in the LPPM ITK format: **Research proposal**, **Research progress report**, and **Final research report**. They use A4 paper, 2.54 cm margins, 12 pt type with 1.15 line spacing, and Vancouver citations.

Open the **Template gallery**, choose the **Research** category, and create a project from the template you need. The new project stays private until you share it.

## Filling in the details

The cover and approval page data live at the top of `main.typ`: title, scheme, theme, topic, SDG numbers (at most three), research team, lead researcher details, funding, and signatories. The cover, the approval page, and the coloured SDG boxes are generated from that data.

Comments that start with `// Panduan` hold the LPPM guidance for each chapter. Comments are not printed, so you can leave them in place.

All bundled content is sample text. Replace the names, staff numbers, letter numbers, and chapter text with your own.

## Automatic budget totals

In the budget justification, budget recap, expenditure statement (SPTB), and budget revision form you only enter the description, quantity, unit, and unit price. Amounts, subtotals, and totals are calculated for you. The proposal shows a red warning when output costs exceed 30% of the total budget.

## References

Put your references in `pustaka.bib` (for example a BibTeX export from Zotero or Mendeley) and cite them with `@key`. `vancouver.csl` applies Vancouver numbering and formatting, and only cited works are listed.

## Typeface

The templates use Liberation Serif, which has the same metrics as Times New Roman under a free licence, so pages lay out like the LPPM Word documents.

## Attachments

Upload photos, screenshots of output evidence, or signed PDF letters to the project and insert them with `#image("file-name.png")`.
