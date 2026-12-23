// =========================================================
// ta-itk.typ: gaya laporan Tugas Akhir Institut Teknologi Kalimantan
// Dipakai oleh template Skripsi, Proyek, dan Prototipe di Naskah FSTI ITK.
// Biasanya file ini tidak perlu diubah: isi laporan ada di main.typ.
//
// Format mengikuti Template Laporan TA ITK 2025 dan Cover TA ITK:
// A4; margin kiri 4 cm, atas, kanan, dan bawah 3 cm; Times New Roman 12 pt
// (diganti Liberation Serif, ukuran hurufnya identik); spasi 1,5; judul bab
// 14 pt tebal; abstrak spasi tunggal; sitasi Harvard. Sampul memakai Arial
// (diganti Liberation Sans) di atas latar sampul resmi ITK.
// =========================================================

#let font-utama = "Liberation Serif"
#let font-sampul = "Liberation Sans"

// Jarak baris setara Word untuk Times New Roman 12 pt.
#let spasi-1-5 = 1.07em
#let spasi-1 = 0.5em

#let biru-itk = rgb("#0582e1")
#let abu = luma(110)

#let tahap-ta = state("ta-tahap", "laporan")
#let bolak-balik-ta = state("ta-bolak-balik", false)
#let nomor-lampiran = counter("ta-lampiran")

// ---------------------------------------------------------
// Bantuan umum
// ---------------------------------------------------------

/// Halaman baru; pada cetak bolak-balik, bagian baru dimulai di halaman kanan.
#let halaman-baru() = context pagebreak(
  weak: true,
  to: if bolak-balik-ta.get() { "odd" } else { none },
)

/// Judul bagian tanpa nomor (Kata Pengantar, Daftar Pustaka, dan sejenisnya).
#let judul-bagian(judul, baru: true) = {
  if baru { halaman-baru() }
  heading(level: 1, numbering: none, judul)
}

/// Isi yang hanya tercetak pada proposal (tahap "proposal" atau
/// "revisi-proposal"), misalnya Rencana Jadwal.
#let khusus-proposal(isi) = context {
  if tahap-ta.get() != "laporan" { isi }
}

/// Isi yang hanya tercetak pada laporan akhir.
#let khusus-laporan(isi) = context {
  if tahap-ta.get() == "laporan" { isi }
}

/// Kotak pengganti gambar. Ganti dengan image("nama-file.png", width: 80%).
#let kotak-gambar(keterangan, tinggi: 4.5cm) = rect(
  width: 75%,
  height: tinggi,
  fill: luma(246),
  stroke: (paint: luma(175), dash: "dashed"),
  align(center + horizon, text(size: 10pt, fill: abu, keterangan)),
)

/// Diagram alir vertikal sederhana: langkah pertama dan terakhir berbentuk
/// terminal (Mulai/Selesai), sisanya kotak proses.
#let diagram-alir(..langkah) = {
  let daftar = langkah.pos()
  let panah = {
    set align(center)
    stack(
      dir: ttb,
      line(length: 0.45cm, angle: 90deg, stroke: 0.7pt),
      polygon(fill: black, (-3pt, 0pt), (3pt, 0pt), (0pt, 5pt)),
    )
  }
  set align(center)
  set text(size: 11pt)
  set par(first-line-indent: 0pt, justify: false, leading: spasi-1)
  stack(dir: ttb, ..daftar.enumerate().map(((i, isi)) => {
    let ujung = i == 0 or i == daftar.len() - 1
    let kotak = box(
      width: if ujung { 4cm } else { 7cm },
      inset: (x: 10pt, y: 7pt),
      radius: if ujung { 12pt } else { 2pt },
      stroke: 0.7pt,
      align(center, isi),
    )
    if i == 0 { kotak } else { stack(dir: ttb, panah, kotak) }
  }))
}

// Baris "Label : isi" yang rapi untuk identitas.
#let tabel-isian(..baris, kolom-label: auto) = grid(
  columns: (kolom-label, auto, 1fr),
  column-gutter: 0.5em,
  row-gutter: 0.75em,
  ..baris.pos().map(((label, isi)) => (label, [:], isi)).flatten(),
)

#let orang-nama(o) = if type(o) == dictionary { o.nama } else { o }
#let orang-nip(o) = if type(o) == dictionary and "nip" in o { o.nip } else { "" }

/// Blok tanda tangan: peran, ruang tanda tangan, nama, dan NIP.
#let tanda-tangan(peran, orang, nip-label: "NIP./NIPH.") = align(center, block({
  set par(first-line-indent: 0pt, justify: false, leading: spasi-1)
  if peran != none { peran; linebreak() }
  v(2.1cm)
  orang-nama(orang)
  linebreak()
  [#nip-label #orang-nip(orang)]
}))

#let kotak-materai = rect(
  width: 2.6cm,
  height: 1.7cm,
  stroke: (paint: luma(160), dash: "dashed"),
  align(center + horizon, text(size: 8pt, fill: abu)[Materai \ Rp10.000]),
)

// ---------------------------------------------------------
// Sampul (latar resmi ITK di folder sampul/)
// ---------------------------------------------------------

#let label-tahap(tahap) = if tahap == "laporan" { "LAPORAN" } else { "PROPOSAL" }

#let alamat-sampul(data) = {
  set par(leading: 0.6em, spacing: 0.6em)
  [PROGRAM STUDI #upper(data.prodi)]
  linebreak()
  [Jurusan #data.jurusan]
  linebreak()
  [Fakultas #data.fakultas]
  linebreak()
  [Institut Teknologi Kalimantan]
  linebreak()
  [Balikpapan, #data.tahun]
}

#let halaman-sampul(latar, isi) = page(
  margin: 0pt,
  header: none,
  footer: none,
  numbering: none,
  background: image(latar, width: 100%, height: 100%),
  {
    set text(font: font-sampul, size: 12pt)
    set par(first-line-indent: 0pt, justify: false, leading: 0.6em, spacing: 0.6em)
    set align(center)
    isi
  },
)

#let sampul-depan(jenis, tahap, data) = halaman-sampul("sampul/sampul-depan.png", {
  place(top + center, dy: 8.3cm, block(width: 14.5cm, {
    text(size: 16pt, weight: "bold")[#label-tahap(tahap) \ TUGAS AKHIR #upper(jenis)]
    v(1.7cm)
    text(size: 16pt, weight: "bold", upper(data.judul))
    v(1.7cm)
    text(weight: "bold", upper(data.nama))
    linebreak()
    data.nim
  }))
  place(bottom + center, dy: -3.4cm, block(width: 14.5cm, alamat-sampul(data)))
})

#let sampul-dalam(jenis, tahap, data) = halaman-sampul("sampul/sampul-dalam.png", {
  place(top + center, dy: 7.6cm, block(width: 14.5cm, {
    text(size: 16pt, weight: "bold")[#label-tahap(tahap) \ TUGAS AKHIR #upper(jenis)]
    v(1.1cm)
    text(size: 16pt, weight: "bold", upper(data.judul))
    v(1.1cm)
    if tahap == "laporan" [
      Disusun untuk memenuhi salah satu syarat memperoleh gelar \ #data.gelar
    ] else [
      Disusun untuk memenuhi salah satu syarat kelulusan \ mata kuliah Tugas Akhir
    ]
    v(1.1cm)
    text(weight: "bold", upper(data.nama))
    linebreak()
    data.nim
    v(1.1cm)
    [Dosen Pembimbing]
    linebreak()
    text(weight: "bold", orang-nama(data.pembimbing-utama))
    linebreak()
    text(weight: "bold", orang-nama(data.pembimbing-pendamping))
  }))
  place(bottom + center, dy: -3.2cm, block(width: 14.5cm, alamat-sampul(data)))
})

/// Sampul belakang berisi biodata dan pas foto 4x6.
#let sampul-belakang(data) = halaman-sampul("sampul/sampul-belakang.png", {
  let bio = data.at("biodata", default: (:))
  let foto = bio.at("foto", default: none)
  if foto != none {
    place(top + left, dx: 2.93cm, dy: 5.95cm, image(foto, width: 3.98cm, height: 5.98cm, fit: "cover"))
  }
  place(top + left, dx: 8cm, dy: 5.95cm, block(width: 10cm, {
    set align(left)
    text(size: 14pt, weight: "bold")[Biodata Penulis]
    v(0.6cm)
    tabel-isian(
      ([Nama], data.nama),
      ([Tempat, Tanggal Lahir], bio.at("ttl", default: "")),
      ([Alamat], bio.at("alamat", default: "")),
      ([Email], bio.at("email", default: "")),
    )
  }))
})

/// Punggung buku: tulisan putih dibaca dari atas ke bawah di jalur biru.
#let punggung-buku(data) = halaman-sampul("sampul/sampul-punggung.png", {
  let lebar = 1.52cm
  let panjang = 20.9cm
  place(top + left, dx: 9.74cm, dy: 8.5cm, block(width: lebar, height: panjang, rotate(
    90deg,
    reflow: true,
    block(width: panjang, height: lebar, inset: (x: 0.4cm), {
      set text(fill: white, weight: "bold", size: 9pt)
      set par(leading: 0.4em)
      grid(
        columns: (auto, 1fr, auto),
        rows: 1fr,
        column-gutter: 0.6cm,
        align: horizon,
        [#data.nim],
        align(center, upper(data.judul)),
        [#data.fakultas-singkat -- #data.tahun],
      )
    }),
  )))
})

// ---------------------------------------------------------
// Halaman awal
// ---------------------------------------------------------

#let pernyataan-orisinalitas(data) = {
  judul-bagian[Pernyataan Orisinalitas Tugas Akhir]
  [Dengan ini saya menyatakan bahwa isi sebagian maupun keseluruhan Tugas Akhir saya dengan judul *#data.judul* adalah benar-benar hasil karya intelektual mandiri, diselesaikan tanpa menggunakan bahan-bahan yang tidak diizinkan dan bukan merupakan karya pihak lain yang saya akui sebagai karya sendiri. Semua referensi yang dikutip maupun dirujuk telah ditulis secara lengkap pada daftar pustaka. Apabila ternyata pernyataan ini tidak benar, saya bersedia menerima sanksi sesuai peraturan yang berlaku.]
  v(1cm)
  align(right, block(width: 7.5cm, {
    set align(left)
    set par(first-line-indent: 0pt, justify: false, leading: spasi-1)
    [Balikpapan, #data.tanggal]
    v(0.3cm)
    kotak-materai
    v(0.3cm)
    data.nama
    linebreak()
    [NIM. #data.nim]
  }))
}

#let persetujuan-publikasi(data) = {
  judul-bagian[Pernyataan Persetujuan Publikasi Tugas Akhir untuk Kepentingan Akademis]
  set par(first-line-indent: 0pt)
  [Sebagai sivitas akademik Institut Teknologi Kalimantan, saya yang bertanda tangan di bawah ini:]
  v(0.4cm)
  tabel-isian(
    ([Nama], data.nama),
    ([NIM], data.nim),
    ([Program Studi], data.prodi),
    ([Jurusan], data.jurusan),
    ([Fakultas], data.fakultas),
  )
  v(0.4cm)
  [demi pengembangan ilmu pengetahuan, menyetujui untuk memberikan kepada Institut Teknologi Kalimantan Hak Bebas Royalti Non-eksklusif (_Non-exclusive Royalty Free Right_) atas karya ilmiah saya yang berjudul:]
  align(center, block(width: 90%, above: 1em, below: 1em, {
    set par(justify: false, leading: spasi-1)
    strong(data.judul)
  }))
  [beserta perangkat yang ada (jika diperlukan). Dengan Hak Bebas Royalti Non-eksklusif ini, Institut Teknologi Kalimantan berhak menyimpan, mengalihmediakan, mengelola dalam bentuk pangkalan data (_database_), merawat, dan memublikasikan tugas akhir saya selama tetap mencantumkan nama saya sebagai penulis/pencipta dan sebagai pemilik Hak Cipta.]
  parbreak()
  [Demikian pernyataan ini saya buat dengan sebenarnya.]
  v(0.6cm)
  align(right, block(width: 7.5cm, {
    set align(left)
    set par(justify: false, leading: spasi-1)
    [Balikpapan, #data.tanggal]
    v(2.1cm)
    data.nama
    linebreak()
    [NIM. #data.nim]
  }))
}

#let lembar-pengesahan(data) = {
  judul-bagian[Lembar Pengesahan]
  set align(center)
  set par(first-line-indent: 0pt, justify: false, leading: spasi-1, spacing: 0.9em)
  [TUGAS AKHIR \ Disusun untuk memenuhi syarat memperoleh gelar \ #data.gelar \ pada \ Program Studi S-1 #data.prodi \ Jurusan #data.jurusan \ Fakultas #data.fakultas \ Institut Teknologi Kalimantan]
  v(0.7cm)
  [Judul Tugas Akhir:]
  v(0.2cm)
  text(size: 14pt, weight: "bold", upper(data.judul))
  v(0.6cm)
  [Oleh: \ #data.nama \ NIM. #data.nim]
  v(0.6cm)
  [Disetujui oleh Tim Penguji Tugas Akhir:]
  v(0.3cm)
  let titik = box(width: 2.6cm, repeat[.])
  set align(left)
  grid(
    columns: (1fr, auto, auto),
    column-gutter: 0.5cm,
    row-gutter: 0.9cm,
    align: bottom,
    [1. #orang-nama(data.pembimbing-utama)], [Pembimbing Utama], titik,
    [2. #orang-nama(data.pembimbing-pendamping)], [Pembimbing Pendamping], titik,
    [3. #orang-nama(data.penguji-1)], [Penguji I], titik,
    [4. #orang-nama(data.penguji-2)], [Penguji II], titik,
  )
  v(1fr)
  align(center, strong[BALIKPAPAN \ #upper(data.bulan-tahun)])
}

#let lembar-persetujuan(data, revisi: false) = {
  judul-bagian[Lembar Persetujuan]
  set par(first-line-indent: 0pt, justify: false, leading: spasi-1, spacing: 0.9em)
  [Proposal Tugas Akhir dengan judul:]
  align(center, block(width: 90%, above: 1em, below: 1em, {
    set par(justify: false, leading: spasi-1)
    strong["#upper(data.judul)"]
  }))
  [Yang disusun oleh:]
  tanda-tangan(none, (nama: data.nama, nip: data.nim), nip-label: "NIM.")
  v(0.6cm)
  if revisi [Telah diperiksa dan disetujui oleh tim penguji:] else [Telah diperiksa dan disetujui oleh dosen pembimbing:]
  v(0.4cm)
  grid(
    columns: (1fr, 1fr),
    row-gutter: 0.9cm,
    tanda-tangan([Dosen Pembimbing Utama], data.pembimbing-utama),
    tanda-tangan([Dosen Pembimbing Pendamping], data.pembimbing-pendamping),
    ..if revisi {
      (tanda-tangan([Dosen Penguji I], data.penguji-1), tanda-tangan([Dosen Penguji II], data.penguji-2))
    } else { () },
  )
}

#let kata-pengantar-halaman(data, isi) = {
  judul-bagian[Kata Pengantar]
  isi
  v(0.8cm)
  align(right, block({
    set align(left)
    set par(first-line-indent: 0pt, justify: false, leading: spasi-1)
    [Balikpapan, #data.bulan-tahun]
    v(1.6cm)
    [Penyusun]
  }))
}

#let abstrak-halaman(data, abstrak, inggris: false) = {
  halaman-baru()
  set text(lang: if inggris { "en" } else { "id" })
  align(center, block(width: 100%, {
    set par(first-line-indent: 0pt, justify: false, leading: 0.6em)
    text(size: 14pt, weight: "bold", upper(if inggris { data.judul-inggris } else { data.judul }))
  }))
  v(0.6cm)
  {
    set par(first-line-indent: 0pt, justify: false)
    if inggris {
      tabel-isian(
        ([By], data.nama),
        ([Student Identity Number], data.nim),
        ([Supervisor], orang-nama(data.pembimbing-utama)),
        ([Co-supervisor], orang-nama(data.pembimbing-pendamping)),
      )
    } else {
      tabel-isian(
        ([Nama Mahasiswa], data.nama),
        ([NIM], data.nim),
        ([Dosen Pembimbing Utama], orang-nama(data.pembimbing-utama)),
        ([Dosen Pembimbing Pendamping], orang-nama(data.pembimbing-pendamping)),
      )
    }
  }
  heading(level: 1, numbering: none, if inggris [Abstract] else [Abstrak])
  {
    set par(leading: spasi-1, spacing: 1em)
    abstrak.isi
    parbreak()
    set par(first-line-indent: 0pt)
    strong(if inggris [Keywords: ] else [Kata kunci: ])
    abstrak.at(if inggris { "keywords" } else { "kata-kunci" }).join(", ")
  }
}

#let daftar-notasi-halaman(notasi) = {
  judul-bagian[Daftar Notasi]
  figure(
    kind: "notasi",
    supplement: none,
    outlined: false,
    table(
      columns: (auto, 1fr, auto),
      align: (center, left, center),
      table.header([Notasi], [Keterangan], [Satuan]),
      ..notasi.flatten(),
    ),
  )
}

// ---------------------------------------------------------
// Bagian akhir
// ---------------------------------------------------------

/// Lampiran bernomor huruf: #lampiran[Data Kuesioner] menjadi LAMPIRAN A.
#let lampiran(judul) = {
  halaman-baru()
  nomor-lampiran.step()
  context {
    let huruf = nomor-lampiran.display("A")
    heading(level: 1, numbering: none, if judul == none [Lampiran #huruf] else [Lampiran #huruf \ #judul])
  }
}

/// Riwayat penulis dengan pas foto 3x4 di kanan atas.
#let riwayat-penulis(foto: none, isi) = {
  judul-bagian[Riwayat Penulis]
  let pas-foto = if foto != none {
    image(foto, width: 3cm, height: 4cm, fit: "cover")
  } else {
    rect(width: 3cm, height: 4cm, stroke: (paint: luma(175), dash: "dashed"),
      align(center + horizon, text(size: 9pt, fill: abu)[Pas foto \ 3 × 4]))
  }
  grid(columns: (1fr, auto), column-gutter: 0.8cm, isi, pas-foto)
}

// ---------------------------------------------------------
// Dokumen
// ---------------------------------------------------------

#let tugas-akhir(
  jenis: "Skripsi",
  tahap: "laporan",
  data: (:),
  kata-pengantar: [],
  abstrak: (isi: [], kata-kunci: ()),
  abstract: (isi: [], keywords: ()),
  notasi: none,
  sampul-cetak: true,
  bolak-balik: false,
  body,
) = {
  assert(
    tahap in ("proposal", "revisi-proposal", "laporan"),
    message: "tahap harus \"proposal\", \"revisi-proposal\", atau \"laporan\"",
  )

  set document(title: data.judul, author: data.nama)
  set page(
    paper: "a4",
    margin: if bolak-balik {
      (inside: 4cm, outside: 3cm, top: 3cm, bottom: 3cm)
    } else {
      (left: 4cm, right: 3cm, top: 3cm, bottom: 3cm)
    },
  )
  set text(font: font-utama, size: 12pt, lang: "id", region: "ID")
  set par(
    justify: true,
    leading: spasi-1-5,
    spacing: spasi-1-5,
    first-line-indent: (amount: 1.27cm, all: true),
  )
  tahap-ta.update(tahap)
  bolak-balik-ta.update(bolak-balik)

  // Judul: BAB bernomor di halaman baru, bagian tanpa nomor rata tengah.
  set heading(numbering: "1.1", supplement: [Bab])
  show heading.where(level: 2): set heading(supplement: [Subbab])
  show heading.where(level: 3): set heading(supplement: [Subbab])
  show heading: set text(size: 12pt, weight: "bold")
  show heading: set par(first-line-indent: 0pt, justify: false, leading: 0.6em)
  show heading.where(level: 1): it => {
    counter(figure.where(kind: image)).update(0)
    counter(figure.where(kind: table)).update(0)
    counter(math.equation).update(0)
    if it.numbering != none { halaman-baru() }
    set text(size: 14pt)
    block(width: 100%, above: 1.8em, below: 1.4em, align(center, {
      if it.numbering != none [BAB #counter(heading).display("1") \ ]
      upper(it.body)
    }))
  }
  show heading.where(level: 2): it => block(above: 1.3em, below: 1em, sticky: true, {
    counter(heading).display(it.numbering)
    h(0.8em)
    it.body
  })
  show heading.where(level: 3): it => block(above: 1.2em, below: 1em, sticky: true, {
    counter(heading).display(it.numbering)
    h(0.8em)
    it.body
  })

  // Gambar, tabel, dan persamaan bernomor per bab: Gambar 2.1, Tabel 3.2, (4.1).
  let nomor-bab(..n) = numbering("1.1", counter(heading).get().first(), ..n)
  set figure(numbering: nomor-bab, gap: 0.8em)
  set figure.caption(separator: [ ])
  show figure.where(kind: table): set figure.caption(position: top)
  show figure.where(kind: table): set block(breakable: true)
  show figure.caption: set par(leading: spasi-1, first-line-indent: 0pt, justify: false)
  show figure: set block(above: 1.2em, below: 1.2em)
  set math.equation(numbering: (..n) => "(" + nomor-bab(..n) + ")", supplement: [Persamaan])
  set table(stroke: 0.5pt, inset: (x: 6pt, y: 5pt))
  show table: set text(size: 11pt)
  show table: set par(leading: spasi-1, spacing: 0.6em, first-line-indent: 0pt, justify: false)
  show table.cell.where(y: 0): set text(weight: "bold")
  set list(indent: 0.4cm)
  set enum(indent: 0.4cm)
  show bibliography: set par(first-line-indent: 0pt, hanging-indent: 1.27cm, spacing: spasi-1-5)

  // Daftar isi: bab dan bagian dalam huruf kapital, titik pengisi sampai nomor.
  set outline.entry(fill: repeat(gap: 0.2em)[.])
  show outline.entry: set par(first-line-indent: 0pt, leading: spasi-1)
  show outline.entry.where(level: 1): it => {
    let awalan = if it.element.func() == heading and it.element.numbering != none [BAB #it.prefix()]
    block(above: 1em, link(it.element.location(), it.indented(
      awalan,
      upper(it.body()) + box(width: 1fr, it.fill) + h(0.3em) + it.page(),
      gap: 0.5em,
    )))
  }

  // Sampul dan halaman awal bernomor romawi kecil.
  sampul-depan(jenis, tahap, data)
  sampul-dalam(jenis, tahap, data)

  set page(numbering: "i", number-align: right + bottom)
  counter(page).update(1)

  pernyataan-orisinalitas(data)
  persetujuan-publikasi(data)
  if tahap == "laporan" {
    lembar-pengesahan(data)
  } else {
    lembar-persetujuan(data, revisi: tahap == "revisi-proposal")
  }
  kata-pengantar-halaman(data, kata-pengantar)
  abstrak-halaman(data, abstrak)
  abstrak-halaman(data, abstract, inggris: true)

  judul-bagian[Daftar Isi]
  outline(title: none, depth: 3)
  judul-bagian[Daftar Gambar]
  outline(title: none, target: figure.where(kind: image))
  judul-bagian[Daftar Tabel]
  outline(title: none, target: figure.where(kind: table))
  if notasi != none { daftar-notasi-halaman(notasi) }

  // Isi utama bernomor arab mulai BAB 1.
  set page(numbering: "1")
  counter(page).update(1)
  body

  if sampul-cetak {
    sampul-belakang(data)
    punggung-buku(data)
  }
}
