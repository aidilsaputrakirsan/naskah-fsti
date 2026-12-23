# Naskah FSTI Distribution

Downstream distribution for Naskah FSTI ITK (Fakultas Sains dan Teknologi
Informasi, Institut Teknologi Kalimantan). Product identity, Indonesian
landing/Help content, and faculty-specific configuration live here so the
Community distribution stays neutral.

- Do not add secrets, private hosts, or personal data.
- The native LaTeX worker is not available on the FSTI server, so
  `document_processing.allowed_operations` stays empty; LaTeX projects use the
  browser preview only.
- Help topics provide `en`, `zh-CN`, and `id` sources; Indonesian is the default
  UI language.
- The LPPM ITK research templates (`templates/gallery/penelitian-*`) each carry
  a copy of `lppm-itk.typ`, because every template becomes an independent
  project. Edit the copy in `penelitian-proposal/` and copy it to the other two;
  `web/src/features/templates/naskahResearchTemplates.test.ts` fails when the
  copies differ. Sample content stays dummy: placeholder names, NIPs and letter
  numbers only.
- `vancouver.csl` is the CSL project's NLM/Vancouver style (CC BY-SA 3.0) with
  two documented changes: an explicit `<name/>` in the author macro, which the
  bundled Typst compiler needs to print authors, and Indonesian terms.
- The ITK final-project templates (`templates/gallery/ta-*`: skripsi, proyek,
  prototipe) follow the ITK 2025 TA report template. Each carries identical
  copies of `ta-itk.typ`, `harvard-ta-itk.csl`, and the official cover
  backgrounds in `sampul/`; edit the copies in `ta-skripsi/` and copy them to
  the other two (`web/src/features/templates/naskahThesisTemplates.test.ts`
  fails when they differ). Sample content stays dummy.
- `harvard-ta-itk.csl` is the CSL project's Cite Them Right Harvard style (CC
  BY-SA 3.0) with documented changes: citations with three or more authors
  shorten to "dkk.", the reference list names every author, and "dkk." is
  upright.
- The gallery thumbnails `ta-*.png` are renders of each template's real front
  cover and inner title page; regenerate them when the covers change.
- `typst/catalog.json` bundles Liberation Serif 2.1.5 (SIL OFL 1.1, licence in
  `typst/fonts/liberation-serif-2.1.5/LICENSE`) as the metric-compatible Times
  New Roman substitute for every project, and Liberation Sans 2.1.5 Regular and
  Bold (same licence, `typst/fonts/liberation-sans-2.1.5/LICENSE`) as the Arial
  substitute for the final-project covers.
