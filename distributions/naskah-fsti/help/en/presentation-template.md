## Naskah FSTI presentation

The **Naskah FSTI presentation** template produces 16:9 slides in the Naskah FSTI style: Naskah green, a numbered margin rule on the left, and a thin progress bar at the foot of each slide so the audience knows where the talk is. It uses no external packages, so it compiles offline.

Open the **Template gallery**, choose the **Presentation** category, and create a project from **Naskah FSTI presentation**. The sample content is a research results seminar with sample data.

## One conclusion per slide

The template follows the *assertion-evidence* method: each slide title is a one-sentence conclusion, and the slide body is the evidence.

- Write the title as a sentence, such as "The parking area recorded twice the PM2.5 of classrooms", not just "Results". Keep it to two lines.
- Use charts, numbers, images, or process steps as evidence. Keep lists to 2–4 items.
- Repeat the main message on the closing slide.

## Your details

Presenter details live in `#show: presentasi.with(...)` at the top of `main.typ`: title, subtitle, presenter, affiliation, event, date, a short title for the slide footer, and logos. The title slide is built from them. Change the colour of every slide with `warna: rgb("#0582e1")`.

## Slide components

- `#slide[Title][body]`: a content slide. Add `rata: top` for long content.
- `#bagian[Title][summary]`: a dark green section divider.
- `#agenda()`: a list of sections that fills itself in.
- `#kolom(rasio: (1fr, 1fr))[left][right]`: two or more columns.
- `#angka-kunci(("48", [label], [note]), ...)`: large numbers for 2–4 findings.
- `#grafik-batang(satuan: "µg/m³", sorot: 0, ("Label", 48), ...)`: a horizontal bar chart; the `sorot` bar uses the main colour.
- `#alur(("Step", [explanation]), ...)`: a 3–5 step process.
- `#kutipan[...]`: a highlighted research question or quote.
- `#kotak-visual[...]`: an image placeholder. Upload an image, then replace it with `image("photo.jpg", width: 100%)`.
- `#sorot[...]`: coloured emphasis inside a sentence.
- `#sumber[...]`: a small source note at the bottom of the slide.
- `#slide-pustaka("pustaka.bib")` and `#penutup[message]`: references and the closing slide.

## Presenting

Download the PDF and open it full screen in a PDF reader. Every slide title is also a PDF bookmark, so you can jump between sections during questions.
