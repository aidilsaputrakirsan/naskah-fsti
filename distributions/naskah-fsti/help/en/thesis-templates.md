## ITK final-project templates

The template gallery has three final-project (Tugas Akhir, TA) types that follow the ITK 2025 TA report template: **Thesis (Skripsi)**, **Project (Proyek)**, and **Prototype (Prototipe)**. The format is A4 with a 4 cm left margin and 3 cm top, right, and bottom margins, 12 pt text with 1.5 line spacing, 14 pt bold chapter titles, and Harvard citations.

Open the **Template gallery**, choose the **Final project** category, and create a project from your TA type. The new project stays private until you share it with your supervisors.

## Filling in your details

All details sit at the top of `main.typ`: the title (Indonesian and English), name, student number, study programme, department, faculty, degree, supervisors, examiners, dates, and biography. The covers, statement pages, approval or endorsement page, abstract pages, and book spine are filled in from these details.

Each chapter starts with the guidance text from the official ITK TA template. Replace it with your own writing. Comments that start with `// Panduan` are not printed.

## Proposal or report stage

Set `tahap` in `main.typ`:

- `"proposal"`: the cover says PROPOSAL and the supervisors' approval page is included.
- `"revisi-proposal"`: the approval page is signed by the supervisors and both examiners.
- `"laporan"`: the cover says LAPORAN (report) and the examiners' endorsement page is included.

Sections meant only for the proposal, such as the schedule, are wrapped in `#khusus-proposal[...]` and disappear from the report automatically.

## Covers and printing

The PDF opens with the front cover and the inner title page on the official ITK backgrounds. With `sampul-cetak: true`, it ends with the back cover (biography and a 4×6 photo) and the book spine for the print shop. To show the photo, upload it to the project and set `foto: "pas-foto.jpg"` in the biography.

For double-sided printing, set `bolak-balik: true`: every section starts on a right-hand page and the 4 cm margin always sits on the binding side.

## Figures, tables, and equations

Figures, tables, and equations are numbered by chapter (Gambar 2.1, Tabel 3.2, (4.1)) and appear automatically in the lists of figures and tables. Table captions go above the table and figure captions below the figure. Upload an image to the project, then replace `kotak-gambar[...]` with `image("file-name.png", width: 80%)`. Refer to it by label, for example `@gbr:alur`.

## References

Write references in `pustaka.bib`, for example a BibTeX export from Zotero or Mendeley, and cite them with `@key`. The Harvard style in `harvard-ta-itk.csl` prints citations such as (Author, 2024) and shortens three or more authors to (Author dkk., 2024). The reference list is alphabetical and includes only cited works. You can also link the project to Zotero under **Settings → Zotero**.

## Fonts

The report body uses Liberation Serif and the covers use Liberation Sans. They match Times New Roman and Arial in size and width but are freely licensed, so the layout matches the official Word template.
