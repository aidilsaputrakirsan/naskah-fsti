## ITK practicum module

The **Practicum module (ITK)** template follows the ITK Practicum Module Template (Rev.1): A4, 3 cm left and top margins and 2.5 cm right and bottom margins, 12 pt type with 1.5 line spacing, and 16 pt bold page titles.

Open the **Template gallery**, choose the **Teaching** category, and create a project from **Practicum module (ITK)**. The sample content is a computer networking practicum with sample data.

## Your details

The details live at the top of `main.typ`: course code and name, semester, academic year, authors, reviewer, study programme coordinator, study programme, department, faculty, and approval date. The cover and approval sheet are filled in from them. The cover uses the current ITK logo.

`warna-fakultas` sets the bar on the left of the cover. It defaults to FSTI blue (`#364ccb`). Other faculties can use FPB green `rgb("#43972a")` or FRTI red `rgb("#c43227")`.

## Order of contents

The PDF follows the official template: cover, approval sheet, a full-page laboratory safety (K3) poster, Introduction, Practicum Rules, then the modules.

- `= Pendahuluan` and `= Tata Tertib Praktikum` start a new titled page.
- `#modul[Practicum name]` starts a new module on a new page, numbered MODUL 1, MODUL 2, and so on.
- `== Title` adds a subheading, such as objectives, theory, equipment and materials, procedure, assignment, and appendix.

## Guidance boxes

The yellow `#panduan[...]` boxes hold the guidance from the official template. When you finish writing, set `panduan: false` to remove every box from the PDF at once.

## Equipment, materials, figures, and equations

List equipment with `#tabel-alat(...)` and materials with `#tabel-bahan(...)`. Each row is `([name and specification], [quantity], [unit])`; row numbers are added automatically.

Figures, tables, and equations are numbered per module (Gambar 1.1, Tabel 2.1, (1.1)). Upload an image to the project, then replace `kotak-gambar[...]` with `image("file-name.png", width: 70%)`.

## Safety poster and references

The safety poster from the ITK Integrated Laboratory (UPA Laboratorium Terpadu) is `aset/poster-k3-lab-terpadu.jpg`. When a newer version is published, upload it and change the file name in `poster-k3`.

References come from `pustaka.bib`, for example a BibTeX export from Zotero or Mendeley. Every entry in that file appears in the references section, and you can cite them in a module with `@key`.

## Extra options

`daftar-isi: true` adds a table of contents after the safety poster, and `nomor-halaman: true` adds page numbers. Neither is part of the official template, so both are off by default.
