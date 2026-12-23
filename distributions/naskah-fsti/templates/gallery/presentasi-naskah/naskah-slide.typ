// =====================================================================
// naskah-slide.typ: gaya presentasi khas Naskah FSTI (16:9, tanpa paket)
//
// Prinsip desain (metode assertion-evidence, Alley):
// - Judul slide berupa SATU kalimat kesimpulan, rata kiri, maksimal 2 baris.
// - Isi slide adalah bukti: grafik, angka, gambar, atau alur; bukan
//   tumpukan poin. Batasi daftar 2–4 butir.
// - Huruf sans serif besar (judul 30 pt, isi 20 pt), tanpa huruf kapital
//   semua dan tanpa garis bawah.
// Motif khas: garis margin "naskah" di kiri dengan nomor slide, dan bilah
// kemajuan tipis di kaki slide agar audiens tahu posisi presentasi.
//
// Modul ini tidak memakai paket eksternal, jadi bisa dikompilasi luring.
// =====================================================================

#let font-slide = "Liberation Sans"
#let font-angka = "DejaVu Sans Mono"

// Ukuran 16:9 (sama dengan 13,333 × 7,5 inci di PowerPoint).
#let lebar-slide = 33.867cm
#let tinggi-slide = 19.05cm

// Warna diturunkan dari satu warna utama; ubah lewat parameter `warna`.
#let warna-naskah = rgb("#1e7f4f")
#let tinta = rgb("#17201b")
#let abu = rgb("#5b6560")
#let garis = rgb("#d9ded9")
#let kertas = rgb("#fbfbf8")

#let palet-ta = state("palet-naskah", (
  utama: warna-naskah,
  tua: warna-naskah.darken(62%),
  muda: warna-naskah.lighten(88%),
  redup: warna-naskah.lighten(55%).desaturate(35%),
))
#let info-ta = state("info-naskah", (:))
#let nomor-bagian = counter("bagian-naskah")

// Ambil palet di dalam `context`.
#let palet() = palet-ta.get()

// Nomor dua digit: 1 → "01", 12 → "12".
#let dua-digit(n) = if n < 10 { "0" + str(n) } else { str(n) }

// ---------------------------------------------------------------------
// Unsur kecil
// ---------------------------------------------------------------------

// Teks penekanan (hijau tebal), mis. #sorot[dua kali lipat].
#let sorot(isi) = context text(fill: palet().utama, weight: "bold", isi)

// Baris sumber/keterangan kecil di bawah bukti.
#let sumber(isi) = place(bottom + left, text(size: 12pt, fill: abu, isi))

// Bagian yang sedang aktif, mis. "02 · Metode".
#let label-bagian() = context {
  let sebelum = query(heading.where(level: 1).before(here()))
  if sebelum.len() == 0 { return }
  let n = nomor-bagian.get().first()
  text(size: 14pt, fill: palet().utama, weight: "bold")[
    #dua-digit(n)#h(0.5em)·#h(0.5em)#sebelum.last().body
  ]
}

// ---------------------------------------------------------------------
// Slide isi: judul = kesimpulan, isi = bukti
// ---------------------------------------------------------------------

// `rata`: posisi bukti di ruang isi (horizon = tengah, top = atas).
#let slide(judul, isi, rata: horizon) = {
  pagebreak(weak: true)
  label-bagian()
  v(0.4cm, weak: true)
  heading(level: 2, judul)
  v(0.5cm)
  block(height: 1fr, width: 100%, inset: (bottom: 0.9cm), align(rata, isi))
}

// Beberapa kolom berdampingan; `rasio` mis. (3fr, 2fr).
#let kolom(rasio: auto, jarak: 1.2cm, ..isi) = {
  let bagian = isi.pos()
  let lebar = if rasio == auto { (1fr,) * bagian.len() } else { rasio }
  grid(columns: lebar, column-gutter: jarak, ..bagian)
}

// Tempat gambar sementara. Ganti dengan image("berkas.png", width: 100%).
#let kotak-visual(keterangan, tinggi: 100%) = context block(
  width: 100%,
  height: tinggi,
  fill: palet().muda.lighten(40%),
  stroke: (paint: palet().redup, thickness: 1pt, dash: "dashed"),
  radius: 4pt,
  align(center + horizon, text(size: 15pt, fill: abu, keterangan)),
)

// Angka kunci besar dengan label; gunakan 2–4 sekaligus.
#let angka-kunci(..data) = context {
  let p = palet()
  let item = data.pos()
  grid(
    columns: (1fr,) * item.len(),
    column-gutter: 1cm,
    align: top + left,
    ..item.map(((nilai, label, ..catatan)) => block(
      width: 100%,
      inset: (top: 0.5cm),
      stroke: (top: 3pt + p.utama),
      stack(
        spacing: 0.35cm,
        text(size: 50pt, weight: "bold", fill: p.utama, nilai),
        text(size: 18pt, fill: tinta, weight: "bold", label),
        ..catatan.map(c => text(size: 14pt, fill: abu, c)),
      ),
    )),
  )
}

// Grafik batang horizontal tanpa paket. `data` berisi pasangan
// (label, nilai); batang ke-`sorot` diberi warna utama.
#let grafik-batang(satuan: "", sorot: none, maks: auto, ..data) = context {
  let p = palet()
  let baris = data.pos()
  let puncak = if maks == auto { calc.max(..baris.map(b => b.at(1))) } else { maks }
  grid(
    columns: (auto, 1fr, auto),
    column-gutter: 0.5cm,
    row-gutter: 0.45cm,
    align: (right + horizon, left + horizon, left + horizon),
    ..baris
      .enumerate()
      .map(((i, (label, nilai))) => {
        let aktif = sorot == i
        let warna = if aktif { p.utama } else { p.redup }
        (
          text(size: 17pt, fill: if aktif { tinta } else { abu }, label),
          box(width: 100%, layout(ruang => box(
            width: ruang.width * nilai / puncak,
            height: 0.75cm,
            fill: warna,
            radius: (right: 3pt),
          ))),
          text(size: 17pt, weight: if aktif { "bold" } else { "regular" }, fill: if aktif { p.utama } else { abu })[
            #nilai#if satuan != "" [ #satuan]
          ],
        )
      })
      .flatten(),
  )
}

// Alur/proses berurutan (3–5 langkah): ("Judul", [penjelasan]).
#let alur(..langkah) = context {
  let p = palet()
  let item = langkah.pos()
  grid(
    columns: (1fr,) * item.len(),
    column-gutter: 0.8cm,
    align: top + left,
    ..item.enumerate().map(((i, (judul, isi))) => block(
      width: 100%,
      inset: (top: 0.45cm),
      stroke: (top: 3pt + if i == 0 { p.utama } else { p.redup }),
      stack(
        spacing: 0.3cm,
        text(font: font-angka, size: 14pt, fill: p.utama, dua-digit(i + 1)),
        text(size: 19pt, weight: "bold", judul),
        text(size: 15pt, fill: abu, isi),
      ),
    )),
  )
}

// Kutipan atau pertanyaan penelitian yang ingin ditonjolkan.
#let kutipan(isi, sumber: none) = context block(
  inset: (left: 0.9cm, y: 0.2cm),
  stroke: (left: 4pt + palet().utama),
  {
    text(size: 28pt, weight: "bold", fill: tinta, isi)
    if sumber != none {
      v(0.3cm)
      text(size: 15pt, fill: abu, sumber)
    }
  },
)

// ---------------------------------------------------------------------
// Slide khusus (halaman penuh)
// ---------------------------------------------------------------------

#let deret-logo(logo) = {
  set image(height: 1.6cm)
  stack(dir: ltr, spacing: 0.7cm, ..logo)
}

// Pembatas bagian: latar hijau tua, nomor besar, judul, deskripsi.
#let bagian(judul, ..lain) = context {
  let p = palet()
  let ringkas = lain.pos().at(0, default: none)
  page(fill: p.tua, background: none, footer: none, {
    nomor-bagian.step()
    set text(fill: white)
    place(left + top, dx: -1.1cm, dy: -1.9cm, line(
      start: (0pt, 0pt),
      end: (0pt, tinggi-slide),
      stroke: 0.75pt + p.utama.lighten(20%),
    ))
    v(1fr)
    context text(font: font-angka, size: 92pt, fill: p.utama.lighten(30%), dua-digit(nomor-bagian.get().first()))
    v(0.3cm)
    heading(level: 1, judul)
    if ringkas != none {
      v(0.4cm)
      block(width: 70%, text(size: 21pt, fill: p.muda.darken(8%), ringkas))
    }
    v(1.4fr)
  })
}

// Agenda otomatis dari semua #bagian[...] dalam presentasi.
#let agenda(judul: [Agenda]) = {
  slide(judul, context {
    let p = palet()
    let semua = query(heading.where(level: 1))
    grid(
      columns: (auto, 1fr),
      column-gutter: 0.8cm,
      row-gutter: 0.55cm,
      ..semua
        .enumerate()
        .map(((i, h)) => (
          text(font: font-angka, size: 22pt, fill: p.utama, dua-digit(i + 1)),
          block(
            width: 100%,
            inset: (bottom: 0.4cm),
            stroke: (bottom: 0.75pt + garis),
            text(size: 24pt, weight: "bold", h.body),
          ),
        ))
        .flatten(),
    )
  })
}

// Daftar pustaka ringkas di satu slide.
#let slide-pustaka(berkas, gaya: "apa", judul: [Daftar pustaka]) = slide(judul, rata: top, {
  set text(size: 14pt)
  set par(hanging-indent: 1.2em, spacing: 0.7em, justify: false)
  bibliography(berkas, title: none, style: gaya)
})

// Slide penutup: ulangi pesan utama + kontak.
#let penutup(pesan, kontak: none, salam: [Terima kasih]) = context {
  let p = palet()
  let info = info-ta.get()
  page(background: none, footer: none, {
    place(left + top, dx: -1.1cm, dy: -1.9cm, line(
      start: (0pt, 0pt),
      end: (0pt, tinggi-slide),
      stroke: 0.75pt + p.redup,
    ))
    if info.at("logo", default: ()).len() > 0 { deret-logo(info.logo) }
    v(1fr)
    text(size: 18pt, fill: p.utama, weight: "bold", salam)
    v(0.4cm)
    block(width: 85%, text(size: 36pt, weight: "bold", fill: tinta, pesan))
    v(1fr)
    if kontak != none {
      block(
        width: 100%,
        inset: (top: 0.5cm),
        stroke: (top: 0.75pt + garis),
        text(size: 17pt, fill: abu, kontak),
      )
    }
  })
}

// ---------------------------------------------------------------------
// Fungsi utama
// ---------------------------------------------------------------------

#let presentasi(
  judul: [Judul presentasi],
  subjudul: none,
  penyaji: [Nama Penyaji],
  afiliasi: none,
  acara: none,
  tanggal: none,
  judul-singkat: none,
  logo: (),
  warna: warna-naskah,
  slide-judul: true,
  body,
) = {
  let p = (
    utama: warna,
    tua: warna.darken(62%),
    muda: warna.lighten(88%),
    redup: warna.lighten(55%).desaturate(35%),
  )
  palet-ta.update(p)
  info-ta.update((logo: logo))

  set document(title: judul, author: if type(penyaji) == str { penyaji } else { () })
  set text(font: font-slide, size: 20pt, fill: tinta, lang: "id", region: "ID")
  set par(leading: 0.62em, spacing: 1em, justify: false)

  let kaki = if judul-singkat != none { judul-singkat } else { judul }

  set page(
    width: lebar-slide,
    height: tinggi-slide,
    fill: kertas,
    margin: (left: 3.2cm, right: 2.2cm, top: 1.9cm, bottom: 2.2cm),
    // Garis margin naskah + nomor slide + bilah kemajuan.
    background: context {
      let n = counter(page).get().first()
      let total = counter(page).final().first()
      place(left + top, dx: 2.1cm, dy: 1.9cm, line(
        start: (0pt, 0pt),
        end: (0pt, tinggi-slide - 4.1cm),
        stroke: 0.75pt + p.redup,
      ))
      place(left + top, dx: 0.75cm, dy: 1.95cm, text(font: font-angka, size: 13pt, fill: p.utama, dua-digit(n)))
      place(left + bottom, rect(width: 100%, height: 0.16cm, fill: garis, stroke: none))
      place(left + bottom, rect(width: 100% * n / calc.max(total, 1), height: 0.16cm, fill: p.utama, stroke: none))
    },
    footer: context {
      set text(size: 12pt, fill: abu)
      let n = counter(page).get().first()
      let total = counter(page).final().first()
      grid(
        columns: (1fr, auto),
        [#kaki#if acara != none [#h(0.6em)·#h(0.6em)#acara]],
        text(font: font-angka, size: 11pt)[#n / #total],
      )
    },
    footer-descent: 40%,
  )

  // Judul bagian (pembatas) dan judul slide (kesimpulan).
  show heading.where(level: 1): it => text(size: 46pt, weight: "bold", fill: white, it.body)
  show heading.where(level: 2): it => block(
    width: 92%,
    text(size: 30pt, weight: "bold", fill: tinta, it.body),
  )
  set heading(numbering: none)

  // Daftar: penanda kotak kecil berwarna, jarak lega.
  set list(
    marker: box(width: 0.34em, height: 0.34em, fill: p.utama, baseline: -0.18em),
    indent: 0.2em,
    body-indent: 0.7em,
    spacing: 0.9em,
  )
  set enum(numbering: n => text(fill: p.utama, weight: "bold", [#n.]), spacing: 0.9em)

  // Tabel: hanya garis horizontal, baris kepala berwarna lembut.
  set table(
    stroke: (x, y) => (
      top: if y == 0 { 1.2pt + tinta } else { 0.6pt + garis },
      bottom: 1.2pt + tinta,
    ),
    fill: (x, y) => if y == 0 { p.muda },
    inset: (x: 0.4cm, y: 0.28cm),
  )
  show table: set text(size: 17pt)
  show table.cell.where(y: 0): set text(weight: "bold")

  show math.equation: set text(size: 24pt)
  show raw: set text(font: font-angka, size: 0.85em)
  show link: set text(fill: p.utama)
  show cite: set text(fill: abu)
  set figure(supplement: none, numbering: none)
  show figure.caption: set text(size: 13pt, fill: abu)

  if slide-judul {
    page(background: none, footer: none, margin: (left: 3.2cm, right: 2.2cm, top: 1.6cm, bottom: 0pt), {
      place(left + top, dx: -1.1cm, dy: -1.6cm, line(
        start: (0pt, 0pt),
        end: (0pt, tinggi-slide),
        stroke: 0.75pt + p.redup,
      ))
      if logo.len() > 0 { deret-logo(logo) }
      v(1fr)
      block(width: 88%, text(size: 44pt, weight: "bold", fill: tinta, judul))
      if subjudul != none {
        v(0.2cm)
        block(width: 80%, text(size: 22pt, fill: abu, subjudul))
      }
      v(0.7cm)
      line(length: 3cm, stroke: 4pt + p.utama)
      v(0.6cm)
      stack(
        spacing: 0.3cm,
        text(size: 21pt, weight: "bold", penyaji),
        ..if afiliasi != none { (text(size: 17pt, fill: abu, afiliasi),) },
      )
      v(1fr)
      // Pita bawah: acara dan tanggal.
      if acara != none or tanggal != none {
        pad(left: -3.2cm, right: -2.2cm, block(
          width: 100%,
          inset: (left: 3.2cm, right: 2.2cm, y: 0.65cm),
          fill: p.tua,
          text(size: 15pt, fill: white, {
            if acara != none { acara }
            if acara != none and tanggal != none { h(0.8em) + text(fill: p.utama.lighten(40%))[·] + h(0.8em) }
            if tanggal != none { tanggal }
          }),
        ))
      } else { v(1.6cm) }
    })
  }

  body
}
