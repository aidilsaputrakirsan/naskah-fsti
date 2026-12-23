// =====================================================================
// modul-itk.typ: gaya Modul Praktikum ITK (Template Modul Praktikum Rev.1)
//
// A4, margin kiri 3 cm, atas 3 cm, kanan dan bawah 2,5 cm; Times New Roman
// (Liberation Serif) 12 pt, spasi 1,5; judul halaman 16 pt tebal di tengah,
// subjudul 12 pt tebal huruf kapital. Sampul memakai batang warna fakultas di
// sisi kiri dan logo ITK terbaru.
// =====================================================================

#let font-utama = "Liberation Serif"
#let spasi-1-5 = 1.07em
// Warna resmi fakultas ITK: FSTI #364ccb, FPB #43972a, FRTI #c43227.
#let warna-fsti = rgb("#364ccb")

#let panduan-tampil = state("panduan-modul", true)

// ---------------------------------------------------------------------
// Kotak panduan (kotak kuning pada template Word). Semua kotak hilang
// sekaligus bila `panduan: false`.
// ---------------------------------------------------------------------
#let panduan(isi) = context if panduan-tampil.get() {
  block(
    width: 100%,
    fill: rgb("#fff59d"),
    stroke: 0.5pt + black,
    inset: (x: 6pt, y: 5pt),
    above: 0.6em,
    below: 0.9em,
    breakable: false,
    {
      set text(size: 10pt)
      set par(leading: 0.45em, first-line-indent: 0pt, justify: true, spacing: 0.4em)
      set list(indent: 0.6em, spacing: 0.3em)
      set enum(indent: 0.6em, spacing: 0.3em)
      text(style: "italic")[Panduan (sembunyikan semua dengan `panduan: false`)]
      linebreak()
      isi
    },
  )
}

// ---------------------------------------------------------------------
// Komponen isi
// ---------------------------------------------------------------------

// "- Durasi : … jam." dan "- Kepesertaan : … mahasiswa per kelompok."
#let durasi-kepesertaan(durasi: "……", kepesertaan: "……") = pad(left: 0.6cm, grid(
  columns: (auto, 2.6cm, 1fr),
  column-gutter: 0.6em,
  row-gutter: 0.9em,
  [-], [Durasi], [: #durasi jam.],
  [-], [Kepesertaan], [: #kepesertaan mahasiswa per kelompok.],
))

// Tabel alat atau bahan: baris berisi (nama dan spesifikasi, jumlah, satuan).
#let tabel-kebutuhan(judul, kolom-nama, ..baris) = {
  set par(first-line-indent: 0pt)
  block(below: 0.4em, judul)
  table(
    columns: (1.3cm, 1fr, 2.2cm, 2.2cm),
    align: (center + horizon, left + horizon, center + horizon, center + horizon),
    fill: (x, y) => if y == 0 { luma(200) },
    inset: (x: 6pt, y: 5pt),
    table.header([*No*], align(center)[*#kolom-nama*], [*Jumlah*], [*Satuan*]),
    ..baris.pos().enumerate().map(((i, b)) => ([#(i + 1)], ..b)).flatten(),
  )
}
#let tabel-alat(..baris) = tabel-kebutuhan([Tabel Alat Praktikum], [Nama Alat dan Spesifikasi], ..baris)
#let tabel-bahan(..baris) = tabel-kebutuhan([Tabel Bahan Praktikum], [Nama Bahan dan Spesifikasi], ..baris)

// Tempat gambar sementara; ganti dengan image("berkas.png", width: 70%).
#let kotak-gambar(keterangan, tinggi: 4cm) = block(
  width: 70%,
  height: tinggi,
  stroke: (paint: luma(150), dash: "dashed"),
  align(center + horizon, text(size: 10pt, fill: luma(90), keterangan)),
)

// Pembuka modul baru: "MODUL n" + nama praktikum, di halaman baru.
#let modul(judul) = heading(level: 1, numbering: "1", supplement: [Modul], judul)

// ---------------------------------------------------------------------
// Halaman depan
// ---------------------------------------------------------------------

#let sampul(d) = page(
  margin: (left: 3cm, right: 2.5cm, top: 3cm, bottom: 2.5cm),
  numbering: none,
  footer: none,
  background: place(left + top, rect(width: 2cm, height: 100%, fill: d.warna-fakultas)),
  {
    set align(center)
    set par(first-line-indent: 0pt, leading: 0.65em, justify: false)
    v(0.6cm)
    text(size: 36pt, weight: "bold")[MODUL PRAKTIKUM]
    v(0.5cm)
    text(size: 18pt, weight: "bold", upper[#d.kode-mk - #d.mata-kuliah])
    v(0.2cm)
    text(size: 16pt, weight: "bold", upper[Semester #d.semester #d.tahun-ajar])
    v(1fr)
    image("aset/logo-itk.png", width: 7.3cm)
    v(1fr)
    set text(size: 16pt)
    stack(spacing: 0.75cm, ..d.penyusun)
    v(1.6cm)
    set text(weight: "bold")
    stack(
      spacing: 0.75cm,
      upper[Program Studi #d.prodi],
      upper[Jurusan #d.jurusan],
      upper[Fakultas #d.fakultas],
      [INSTITUT TEKNOLOGI KALIMANTAN],
    )
    v(1.4fr)
  },
)

#let titik-tanda-tangan = box(width: 3.6cm, repeat[.])

#let lembar-pengesahan(d) = page(numbering: none, {
  set par(first-line-indent: 0pt, justify: false)
  align(center, text(size: 16pt, weight: "bold")[LEMBAR PENGESAHAN])
  v(1.2cm)
  let baris(nama) = grid(columns: (1fr, auto), nama, titik-tanda-tangan)
  [*Disusun oleh :*]
  v(0.5cm)
  stack(spacing: 1.1cm, ..d.penyusun.map(baris))
  v(1.6cm)
  [*Direview oleh :*]
  v(0.5cm)
  baris(d.pereview)
  v(1.6cm)
  [*Disahkan oleh :* \ *Koordinator Program Studi #d.prodi*]
  v(0.5cm)
  baris(d.koordinator)
  v(0.9cm)
  [*Disahkan pada tanggal :* \ #d.tanggal-sah]
  v(0.8cm)
  panduan[- Modul praktikum direview oleh dosen selain dosen penyusun.]
})

// Poster K3 dari UPA Laboratorium Terpadu, satu halaman penuh.
#let halaman-poster(poster) = page(margin: 0pt, numbering: none, footer: none, {
  set image(width: 100%, height: 100%, fit: "contain")
  poster
})

// ---------------------------------------------------------------------
// Fungsi utama
// ---------------------------------------------------------------------

#let modul-praktikum(
  kode-mk: "KODE MK",
  mata-kuliah: "Nama Mata Kuliah",
  semester: "Gasal",
  tahun-ajar: "2025/2026",
  penyusun: ("Dosen Penyusun 1",),
  pereview: "Nama Dosen Pereview",
  koordinator: "Nama Koordinator Program Studi",
  prodi: "Nama Program Studi",
  jurusan: "Nama Jurusan",
  fakultas: "Nama Fakultas",
  tanggal-sah: "dd mmmm yyyy",
  warna-fakultas: warna-fsti,
  poster-k3: none,
  panduan: true,
  daftar-isi: false,
  nomor-halaman: false,
  body,
) = {
  let d = (
    kode-mk: kode-mk,
    mata-kuliah: mata-kuliah,
    semester: semester,
    tahun-ajar: tahun-ajar,
    penyusun: penyusun,
    pereview: pereview,
    koordinator: koordinator,
    prodi: prodi,
    jurusan: jurusan,
    fakultas: fakultas,
    tanggal-sah: tanggal-sah,
    warna-fakultas: warna-fakultas,
  )
  panduan-tampil.update(panduan)

  set document(title: [Modul Praktikum #kode-mk #mata-kuliah])
  set page(
    paper: "a4",
    margin: (left: 3cm, right: 2.5cm, top: 3cm, bottom: 2.5cm),
    numbering: if nomor-halaman { "1" } else { none },
    number-align: center,
  )
  set text(font: font-utama, size: 12pt, lang: "id", region: "ID")
  set par(justify: true, leading: spasi-1-5, spacing: spasi-1-5, first-line-indent: (amount: 1.27cm, all: false))
  set list(marker: [-], indent: 0.6cm, body-indent: 0.5em, spacing: spasi-1-5)
  set enum(indent: 0.6cm, body-indent: 0.5em, spacing: spasi-1-5)

  // Judul halaman (Pendahuluan, Tata Tertib) dan pembuka modul.
  set heading(numbering: none)
  show heading.where(level: 1): it => {
    pagebreak(weak: true)
    set align(center)
    set par(first-line-indent: 0pt, justify: false, leading: 0.5em)
    set text(size: 16pt, weight: "bold")
    block(below: 1.3cm, {
      if it.numbering != none [MODUL #counter(heading).display("1") \ ]
      upper(it.body)
    })
  }
  show heading.where(level: 2): it => block(above: 1.2cm, below: 0.8em, sticky: true, text(
    size: 12pt,
    weight: "bold",
    upper(it.body),
  ))
  show heading.where(level: 3): it => block(above: 1em, below: 0.7em, sticky: true, text(size: 12pt, weight: "bold", it.body))

  // Gambar, tabel, dan persamaan dinomori per modul (Gambar 1.1, (1.2)).
  let nomor-per-modul(n) = {
    let m = counter(heading).get().first()
    if m > 0 { str(m) + "." + str(n) } else { str(n) }
  }
  show heading.where(level: 1): it => {
    counter(figure.where(kind: image)).update(0)
    counter(figure.where(kind: table)).update(0)
    counter(math.equation).update(0)
    it
  }
  set figure(numbering: n => context nomor-per-modul(n))
  set figure.caption(separator: [ ])
  show figure.where(kind: table): set figure.caption(position: top)
  show figure.caption: set text(size: 11pt)
  set math.equation(numbering: n => context [(#nomor-per-modul(n))])
  show table: set par(justify: false, first-line-indent: 0pt)
  show table: set text(size: 11pt)
  show raw.where(block: true): set text(size: 10pt)
  show raw.where(block: true): it => block(width: 100%, fill: luma(245), inset: 8pt, radius: 2pt, it)

  // Daftar isi: modul ditulis "Modul 1 Nama".
  show outline.entry.where(level: 1): it => {
    let h = it.element
    if h.numbering != none {
      link(h.location(), it.indented([Modul #counter(heading).at(h.location()).first()], it.inner(), gap: 0.6em))
    } else { it }
  }

  sampul(d)
  lembar-pengesahan(d)
  if poster-k3 != none { halaman-poster(poster-k3) }
  if daftar-isi {
    page(numbering: none, {
      align(center, text(size: 16pt, weight: "bold")[DAFTAR ISI])
      v(1cm)
      outline(title: none, depth: 2)
    })
  }
  if nomor-halaman { counter(page).update(1) }
  body
}
