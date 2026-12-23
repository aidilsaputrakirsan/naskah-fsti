## LPPM ITK research and community service templates

The template gallery has six documents in the LPPM ITK 2026 format:

- **Research** category: Research proposal, Research progress report, and Final research report.
- **Community service** category: the proposal, progress report, and final report for community service (PkM).

They use A4 paper, 2.54 cm margins, 12 pt type with 1.15 line spacing, and Vancouver citations. Research reports are bound with a blue cover and community service reports with a green one.

Open the **Template gallery**, choose the category, and create a project from the template you need. The new project stays private until you share it.

## Filling in the details

The cover and approval page data live at the top of `main.typ`: title, scheme, SDG numbers, team, lead details, partner, funding, and signatories. Research documents also take a research theme and topic. The cover, the approval page, and the coloured SDG boxes are generated from that data.

The research proposal approval page has three variants: the four flagship research focuses (fill in `fokus-riset`; signed by the head of the research centre), supporting focuses and strategic policy research (signed by the dean), and research within a unit (signed by the head of the unit). The comments in `main.typ` explain each one.

Comments that start with `// Panduan` hold the LPPM guidance for each chapter, including word limits. Comments are not printed, so you can leave them in place.

All bundled content is sample text. Replace the names, staff numbers, letter numbers, and chapter text with your own. The officials' names (head of LPPM, commitment officer, treasurer) are placeholders too; fill in the current office holders.

## Automatic budget totals

In the budget justification, budget summary, budget recap, expenditure statement (SPTB), and budget revision form you only enter the line items. Amounts, subtotals, percentages, and totals are calculated for you.

- Ordinary rows: `("Description", quantity, "unit", unit price)`.
- Team fees and wages: `("Team", people, weeks/month, working months, hours/week, rate/hour)`. The table switches to team columns automatically.
- SPTB: `("Description", amount)` per component. A red warning appears when the total exceeds the contract value.

The components and their limits follow the activity type, and a red warning appears when a component falls outside its limit.

- Research: consumables, data collection, data analysis, equipment rental, output costs (at most 30%), and team fees (at most 25%).
- Community service: wages and services (at most 10%), technology and innovation (50%–90%), training (at most 20%), travel (at most 15%), and outputs (at most 15%).

## Ready-made appendices

The templates include the team structure, CVs for the lead and members (tables A–J), the lead's statement letter, the partner's letter of willingness, the student list, logbook, SPTB, budget recap, and budget revision form. The final community service report also has a handover record, an appropriate-technology (TTG) form, and a partner questionnaire. Download the payment order and ITK receipt forms from s.itk.ac.id/spj2026 and insert the scans.

## References

Put your references in `pustaka.bib` (for example a BibTeX export from Zotero or Mendeley) and cite them with `@key`. `vancouver.csl` applies Vancouver numbering and formatting, and only cited works are listed.

## Typeface

The templates use Liberation Serif, which has the same metrics as Times New Roman under a free licence, so pages lay out like the LPPM Word documents.

## Attachments

Upload photos, screenshots of output evidence, or signed PDF letters to the project and insert them with `#image("file-name.png")`.

## Zotero

Connect your Zotero account in **Profile → Zotero**: create an API key at zotero.org with read access to your library (and groups, if you use them) and paste it there. The key is stored encrypted on the server and never shown again.

In a project, open **Settings → Zotero**, choose a library and optionally a collection, name the `.bib` file, and click **Link and pull from Zotero**. After adding references in Zotero, click **Sync**. The file is rewritten on every sync, so edit references in Zotero, not in the file. For a team, use a Zotero group: every project member with write access who belongs to the group can sync. A personal library can only be synced by its owner.
