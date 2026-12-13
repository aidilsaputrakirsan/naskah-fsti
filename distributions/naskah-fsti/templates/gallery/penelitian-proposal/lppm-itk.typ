// =========================================================
// lppm-itk.typ: gaya dokumen penelitian LPPM Institut Teknologi Kalimantan
// Dipakai oleh template Proposal, Laporan Kemajuan, dan Laporan Akhir Penelitian
// di Naskah FSTI ITK. Biasanya file ini tidak perlu diubah: isi dokumen ada di
// main.typ.
//
// Format: A4, margin 2,54 cm, Times New Roman 12 pt (diganti Liberation Serif,
// ukuran hurufnya identik), spasi 1,15, sitasi Vancouver.
// =========================================================

#let font-utama = ("Liberation Serif", "Times New Roman")

// ---------------------------------------------------------
// Angka dan rupiah
// ---------------------------------------------------------

/// 1500000 -> "1.500.000"
#let ribuan(n) = {
  let s = str(int(calc.abs(n)))
  let out = ""
  for (i, c) in s.clusters().enumerate() {
    if i > 0 and calc.rem(s.len() - i, 3) == 0 { out += "." }
    out += c
  }
  if n < 0 { "-" + out } else { out }
}

/// 1500000 -> "Rp 1.500.000"
#let rupiah(n) = "Rp " + ribuan(n)

// ---------------------------------------------------------
// SDGs: kotak berwarna sesuai warna resmi tiap tujuan
// ---------------------------------------------------------

#let sdg-data = (
  ("TANPA KEMISKINAN", "#E5243B"),
  ("TANPA KELAPARAN", "#DDA63A"),
  ("KEHIDUPAN SEHAT DAN SEJAHTERA", "#4C9F38"),
  ("PENDIDIKAN BERKUALITAS", "#C5192D"),
  ("KESETARAAN GENDER", "#FF3A21"),
  ("AIR BERSIH DAN SANITASI LAYAK", "#26BDE2"),
  ("ENERGI BERSIH DAN TERJANGKAU", "#FCC30B"),
  ("PEKERJAAN LAYAK DAN PERTUMBUHAN EKONOMI", "#A21942"),
  ("INDUSTRI, INOVASI DAN INFRASTRUKTUR", "#FD6925"),
  ("BERKURANGNYA KESENJANGAN", "#DD1367"),
  ("KOTA DAN PERMUKIMAN YANG BERKELANJUTAN", "#FD9D24"),
  ("KONSUMSI DAN PRODUKSI YANG BERTANGGUNG JAWAB", "#BF8B2E"),
  ("PENANGANAN PERUBAHAN IKLIM", "#3F7E44"),
  ("EKOSISTEM LAUTAN", "#0A97D9"),
  ("EKOSISTEM DARATAN", "#56C02B"),
  ("PERDAMAIAN, KEADILAN DAN KELEMBAGAAN YANG TANGGUH", "#00689D"),
  ("KEMITRAAN UNTUK MENCAPAI TUJUAN", "#19486A"),
)

#let sdg-kotak(n) = {
  assert(n >= 1 and n <= 17, message: "Nomor SDGs harus 1 sampai 17")
  let (nama, warna) = sdg-data.at(n - 1)
  box(width: 2.4cm, height: 2.4cm, fill: rgb(warna), inset: 5pt, {
    set align(left + top)
    set par(justify: false, leading: 0.35em)
    set text(fill: white, weight: "bold")
    text(size: 22pt)[#n]
    linebreak()
    v(1pt)
    text(size: 6.5pt, nama)
  })
}

// ---------------------------------------------------------
// Judul bagian tanpa nomor (RINGKASAN, DAFTAR PUSTAKA, LAMPIRAN, ...)
// ---------------------------------------------------------

#let bagian(judul) = heading(level: 1, numbering: none, judul)

// Judul lampiran: rata kiri dan tebal. Setiap lampiran mulai di halaman baru,
// kecuali halaman-baru: false.
#let lampiran(judul, halaman-baru: true) = {
  if halaman-baru { pagebreak(weak: true) }
  heading(level: 2, numbering: none, judul)
}

// ---------------------------------------------------------
// Tabel
// ---------------------------------------------------------

#let sel-kepala(body) = table.cell(fill: luma(235), align: center + horizon, strong(body))

/// Tabel dengan kolom "No" otomatis.
/// kepala: judul kolom selain "No"; lebar: lebar kolom selain "No".
#let tabel-bernomor(kepala: (), lebar: auto, ..baris) = {
  let lebar = if lebar == auto { (1fr,) * kepala.len() } else { lebar }
  table(
    columns: (2.2em, ..lebar),
    inset: 5pt,
    align: (x, y) => if x == 0 { center + top } else { left + top },
    table.header(sel-kepala[No], ..kepala.map(sel-kepala)),
    ..baris.pos().enumerate().map(((i, b)) => ([#(i + 1)], ..b)).flatten(),
  )
}

/// Jadwal kegiatan. Setiap kegiatan: ("Nama tahap", (bulan, bulan, ...)).
#let jadwal(jumlah-bulan: 12, ..kegiatan) = {
  let bulan = range(1, jumlah-bulan + 1)
  set text(size: 11pt)
  block(breakable: false, table(
    columns: (2.2em, 1fr, ..((1.6em,) * jumlah-bulan)),
    inset: (x: 3pt, y: 5pt),
    align: (x, y) => if x == 1 { left + horizon } else { center + horizon },
    table.header(
      table.cell(rowspan: 2, sel-kepala[No]),
      table.cell(rowspan: 2, sel-kepala[Tahap Kegiatan]),
      table.cell(colspan: jumlah-bulan, sel-kepala[Bulan ke-]),
      ..bulan.map(b => sel-kepala[#b]),
    ),
    ..kegiatan.pos().enumerate().map(((i, k)) => {
      let (nama, aktif) = k
      ([#(i + 1)], nama, ..bulan.map(b => if b in aktif {
        table.cell(fill: rgb("#2F6DB5"))[]
      } else { [] }))
    }).flatten(),
  ))
}

// ---------------------------------------------------------
// Anggaran: jumlah, subtotal, total, dan batas biaya luaran dihitung otomatis.
// Setiap baris rincian: ("Uraian", banyak, "satuan", harga-satuan).
// ---------------------------------------------------------

#let komponen-anggaran = (
  ("bahan", "Bahan Habis Pakai"),
  ("pengumpulan-data", "Pengumpulan Data"),
  ("analisis-data", "Analisis Data"),
  ("sewa-peralatan", "Sewa Peralatan"),
  ("luaran", "Biaya Luaran (maksimal 30%)"),
)

#let jumlah-rincian(baris) = baris.map(b => b.at(1) * b.at(3)).sum(default: 0)

#let tabel-rincian(baris) = {
  set text(size: 11pt)
  table(
    columns: (2.2em, 1fr, 4em, 4.5em, 6.5em, 7em),
    inset: 5pt,
    align: (x, y) => if x in (1, 3) { left + horizon } else if x == 0 { center + horizon } else { right + horizon },
    table.header(..("No", "Uraian", "Banyak", "Satuan", "Harga Satuan (Rp)", "Jumlah (Rp)").map(sel-kepala)),
    ..baris.enumerate().map(((i, b)) => {
      let (uraian, banyak, satuan, harga) = b
      ([#(i + 1)], uraian, [#banyak], satuan, ribuan(harga), ribuan(banyak * harga))
    }).flatten(),
    table.cell(colspan: 5, align: right, strong(emph[Sub total])),
    strong(ribuan(jumlah-rincian(baris))),
  )
}

/// Justifikasi anggaran lengkap. Contoh:
/// justifikasi-anggaran((bahan: (("Kertas A4", 5, "rim", 55000),), luaran: (...)))
#let justifikasi-anggaran(rincian) = {
  let total = komponen-anggaran.map(((kunci, _)) => jumlah-rincian(rincian.at(kunci, default: ()))).sum()
  for (i, (kunci, judul)) in komponen-anggaran.enumerate() {
    block(above: 1.2em, below: 0.6em, breakable: false)[#(i + 1). #judul]
    tabel-rincian(rincian.at(kunci, default: ()))
  }
  let luaran = jumlah-rincian(rincian.at("luaran", default: ()))
  let persen = if total > 0 { luaran / total * 100 } else { 0 }
  v(1em)
  table(
    columns: (1fr, 8em),
    inset: 5pt,
    align: (x, y) => if x == 0 { left } else { right },
    ..komponen-anggaran.map(((kunci, judul)) => (judul, ribuan(jumlah-rincian(rincian.at(kunci, default: ()))))).flatten(),
    strong[Total Anggaran (Rp)], strong(ribuan(total)),
  )
  if persen > 30 {
    block(fill: rgb("#FDECEA"), stroke: rgb("#C62828"), inset: 8pt, width: 100%, text(fill: rgb("#C62828"))[
      *Perhatian:* biaya luaran #calc.round(persen, digits: 1)% dari total anggaran, melebihi batas 30%.
    ])
  }
}

// ---------------------------------------------------------
// Tanda tangan
// ---------------------------------------------------------

/// Blok tanda tangan: (jabatan: [...], nama: "...", nip: "...")
#let ttd(orang, sapaan: none, ruang: 2.2cm) = {
  set par(justify: false)
  set align(left)
  if sapaan != none { sapaan; linebreak() }
  orang.jabatan
  v(ruang)
  underline(orang.nama)
  linebreak()
  [NIP/NIPH. #orang.nip]
}

// ---------------------------------------------------------
// Lampiran laporan
// ---------------------------------------------------------

/// Catatan harian. Setiap entri: ("tanggal", [kegiatan], [dokumentasi] atau none).
#let log-book(..entri) = {
  set text(size: 11pt)
  table(
    columns: (2.2em, 2.6cm, 1fr, 4.5cm),
    inset: 5pt,
    align: (x, y) => if x == 0 { center + top } else { left + top },
    table.header(..([No], [Tanggal], [Kegiatan], [Dokumentasi]).map(sel-kepala)),
    ..entri.pos().enumerate().map(((i, e)) => {
      let (tanggal, kegiatan, dokumentasi) = e
      ([#(i + 1)], tanggal, kegiatan, if dokumentasi == none { [] } else { dokumentasi })
    }).flatten(),
  )
  [_Keterangan: hasil yang dicapai pada setiap kegiatan (foto, grafik, tabel, catatan, dokumen, data, dst.) dilampirkan._]
}

/// Paragraf pembuka surat dengan identitas penanda tangan dan dasar kontrak.
#let _identitas-kontrak(data, k) = {
  [Yang bertanda tangan di bawah ini:]
  v(0.3em)
  grid(
    columns: (6em, 0.8em, 1fr),
    row-gutter: 0.6em,
    [Nama], [:], k.nama,
    [NIP/NIPH], [:], k.nip,
    [Alamat], [:], k.alamat,
  )
  v(0.3em)
  [berdasarkan Surat Keputusan Nomor #k.nomor-sk tanggal #k.tanggal-sk dan Kontrak Penelitian Nomor #k.nomor-kontrak tanggal #k.tanggal-kontrak mendapatkan anggaran penelitian dengan judul "#data.judul" sebesar #rupiah(k.nilai-kontrak) (#k.terbilang)]
}

/// Surat Pernyataan Tanggung Jawab Belanja (SPTB) 70% atau 100%.
/// tahap: (([Pembayaran tahap 1: ...], 10500000), ...)
#let sptb(data, kontrak, persen: 70, tahap: (), tempat-tanggal: [Balikpapan, ...]) = {
  align(center, block({
    set par(justify: false)
    text(weight: "bold")[
      SURAT PERNYATAAN TANGGUNG JAWAB BELANJA \
      PENELITIAN #persen% \
      INSTITUT TEKNOLOGI KALIMANTAN \
      TAHUN #data.tahun
    ]
  }))
  v(0.8em)
  _identitas-kontrak(data, kontrak)
  [, dengan ketentuan sebagai berikut:]
  enum(
    numbering: "1.",
    [Biaya kegiatan penelitian meliputi:
      #v(0.2em)
      #table(
        columns: (2.2em, 1fr, 9em),
        inset: 5pt,
        align: (x, y) => if x == 2 { right } else if x == 0 { center } else { left },
        table.header(..([No], [Uraian], [Jumlah (Rp)]).map(sel-kepala)),
        ..tahap.enumerate().map(((i, (uraian, nilai))) => ([#(i + 1)], uraian, ribuan(nilai))).flatten(),
        table.cell(colspan: 2, align: right, strong[Jumlah]),
        strong(ribuan(tahap.map(t => t.at(1)).sum(default: 0))),
      )],
    [Jumlah uang tersebut pada angka 1 dipergunakan untuk pelaksanaan kegiatan penelitian sebagaimana tersebut di atas.],
    [Bersedia menyimpan dengan baik seluruh bukti pengeluaran belanja yang telah dilaksanakan.],
    [Bersedia untuk dilakukan pemeriksaan terhadap bukti-bukti pengeluaran oleh aparat pengawas fungsional pemerintah.],
    [Apabila di kemudian hari pernyataan yang saya buat ini mengakibatkan kerugian negara, saya bersedia dituntut penggantian kerugian negara sesuai dengan ketentuan peraturan perundang-undangan.],
  )
  [Demikian surat pernyataan ini dibuat dengan sebenarnya.]
  v(1em)
  align(right, block(width: 6.5cm, breakable: false, {
    set align(left)
    tempat-tanggal
    linebreak()
    [Ketua Tim]
    v(0.4cm)
    box(stroke: 0.5pt + luma(120), inset: 6pt, text(size: 9pt, fill: luma(90))[Meterai \ Rp10.000])
    v(0.4cm)
    underline(kontrak.nama)
    linebreak()
    [NIP/NIPH. #kontrak.nip]
  }))
}

#let komponen-rekap = (
  ..komponen-anggaran.slice(0, 4),
  ("luaran", "Biaya Luaran"),
  ("honorarium", "Biaya Honorarium Tim Peneliti"),
)

/// Rekap penggunaan anggaran (halaman lanskap). Setiap transaksi:
/// ("Uraian", "Penerima", "tanggal", jumlah, (pph21, pph22, pph23, ppn)).
#let rekap-anggaran(transaksi, judul: none, tempat-tanggal: [Balikpapan, ...], penanda-tangan: ()) = page(flipped: true, {
  if judul != none { heading(level: 2, numbering: none, judul) }
  set text(size: 10pt)
  align(center, strong[Tabel Rekap Penggunaan Anggaran])
  v(0.4em)
  let total = 0
  let baris = ()
  for (kunci, judul) in komponen-rekap {
    let daftar = transaksi.at(kunci, default: ())
    for (i, t) in daftar.enumerate() {
      let (uraian, penerima, tanggal, jumlah, pajak) = t
      baris.push(([#(i + 1)], uraian, penerima, tanggal, ribuan(jumlah), ..pajak.map(ribuan)))
    }
    let sub = daftar.map(t => t.at(3)).sum(default: 0)
    total += sub
    baris.push((table.cell(colspan: 4, strong[Sub Total #judul]), strong(ribuan(sub)), [], [], [], []))
  }
  table(
    columns: (2em, 1fr, 3.5cm, 2.4cm, 2.8cm, 2cm, 2cm, 2cm, 2cm),
    inset: 4pt,
    align: (x, y) => if x >= 4 { right + horizon } else if x == 0 { center + horizon } else { left + horizon },
    table.header(
      ..([No], [Uraian], [Penerima], [Tanggal], [Jumlah (Rp)]).map(h => table.cell(rowspan: 2, sel-kepala(h))),
      table.cell(colspan: 4, sel-kepala[Pajak (Rp)]),
      ..([PPh 21], [PPh 22], [PPh 23], [PPN]).map(sel-kepala),
    ),
    ..baris.flatten(),
    table.cell(colspan: 4, strong[Total Pertanggungjawaban Keuangan]), strong(ribuan(total)), [], [], [], [],
  )
  v(1em)
  align(right, tempat-tanggal)
  v(0.3em)
  grid(
    columns: (1fr,) * calc.max(penanda-tangan.len(), 1),
    column-gutter: 1em,
    ..penanda-tangan.map(o => ttd(o, ruang: 1.6cm)),
  )
})

/// Form usulan revisi perubahan anggaran: semula dan menjadi memakai format
/// rincian yang sama dengan justifikasi-anggaran.
#let form-revisi-anggaran(data, kontrak, semula: (:), menjadi: (:), tempat-tanggal: [Balikpapan, ...], mengetahui: ()) = {
  set par(justify: true)
  align(center, text(size: 13pt, weight: "bold")[FORM USULAN REVISI PERUBAHAN ANGGARAN PENELITIAN])
  v(0.8em)
  _identitas-kontrak(data, kontrak)
  [. Dengan ini kami mengajukan usulan revisi perubahan anggaran kegiatan penelitian dengan rincian sebagai berikut:]
  let ringkas(judul, rincian) = {
    v(0.6em)
    strong(judul)
    table(
      columns: (2.2em, 1fr, 9em),
      inset: 5pt,
      align: (x, y) => if x == 2 { right } else if x == 0 { center } else { left },
      table.header(..([No], [Komponen], [Jumlah (Rp)]).map(sel-kepala)),
      ..komponen-anggaran.enumerate().map(((i, (kunci, nama))) => ([#(i + 1)], nama, ribuan(jumlah-rincian(rincian.at(kunci, default: ()))))).flatten(),
      table.cell(colspan: 2, align: right, strong[Total]),
      strong(ribuan(komponen-anggaran.map(((kunci, _)) => jumlah-rincian(rincian.at(kunci, default: ()))).sum())),
    )
  }
  ringkas([Semula], semula)
  ringkas([Menjadi], menjadi)
  v(1em)
  block(breakable: false, {
    set text(size: 11pt)
    align(right, tempat-tanggal)
    v(0.3em)
    grid(
      columns: (1fr,) * (mengetahui.len() + 1),
      column-gutter: 1.5em,
      ..mengetahui.map(o => ttd(o, sapaan: [Mengetahui,], ruang: 1.8cm)),
      ttd((jabatan: [Ketua Tim], nama: kontrak.nama, nip: kontrak.nip), sapaan: [Yang membuat pernyataan,], ruang: 1.8cm),
    )
  })
}

// ---------------------------------------------------------
// Sampul
// ---------------------------------------------------------

#let sampul(jenis, data) = page(footer: none, {
  set align(center)
  set par(justify: false, leading: 0.6em)
  if data.at("sdgs", default: ()).len() > 0 {
    align(right, stack(dir: ltr, spacing: 6pt, ..data.sdgs.map(sdg-kotak)))
  }
  v(1.2cm)
  text(size: 14pt, weight: "bold", jenis)
  v(0.4cm)
  text(size: 11pt)[
    Skema: #data.skema \
    Tema Riset: #data.tema \
    Topik Riset: #data.topik
  ]
  v(1fr)
  image("logo-itk.png", width: 8cm)
  v(1fr)
  text(size: 14pt, weight: "bold", upper(data.judul))
  v(1fr)
  [Tim Peneliti:]
  linebreak()
  for (i, orang) in data.tim.enumerate() {
    [#orang.nama (#orang.prodi)]
    if i == 0 { [ -- Ketua] }
    linebreak()
  }
  if data.at("nomor-surat-tugas", default: none) != none {
    v(0.5cm)
    [Sesuai Surat Penugasan Pelaksanaan Penelitian No: #data.nomor-surat-tugas]
  }
  v(1fr)
  text(weight: "bold")[
    LEMBAGA PENELITIAN DAN PENGABDIAN KEPADA MASYARAKAT \
    INSTITUT TEKNOLOGI KALIMANTAN \
    #data.tahun
  ]
})

// ---------------------------------------------------------
// Halaman pengesahan
// ---------------------------------------------------------

#let halaman-pengesahan(jenis, data, p) = page(footer: none, {
  set par(justify: false, leading: 0.7em)
  align(center, text(weight: "bold")[HALAMAN PENGESAHAN #jenis])
  v(0.8em)
  let k = p.ketua
  let mitra = p.at("mitra", default: none)
  let biaya = p.at("biaya", default: ())
  let baris(no, label, isi) = (no, label, [:], isi)
  grid(
    columns: (1.6em, 15em, 0.8em, 1fr),
    row-gutter: 0.75em,
    ..baris([1.], [Judul Penelitian], data.judul),
    ..baris([2.], [Ketua Tim], []),
    ..baris([], [a. Nama], k.nama),
    ..baris([], [b. NIP/NIPH], k.nip),
    ..baris([], [c. Pangkat/Golongan], k.pangkat),
    ..baris([], [d. Jabatan Fungsional], k.jabatan),
    ..baris([], [e. Program Studi], k.prodi),
    ..baris([], [f. Jurusan], k.jurusan),
    ..baris([], [g. Fakultas], k.fakultas),
    ..baris([], [h. Nomor HP dan Email], k.kontak),
    ..baris([3.], [Jumlah anggota], [#(data.tim.len() - 1) orang]),
    ..baris([4.], [Jumlah mahasiswa yang terlibat], [#p.jumlah-mahasiswa orang]),
    ..baris([5.], [Mitra penelitian (jika ada)], if mitra == none { [--] } else { [] }),
    ..if mitra != none {
      (
        ..baris([], [a. Nama instansi mitra], mitra.nama),
        ..baris([], [b. Nomor HP dan Email], mitra.kontak),
        ..baris([], [c. Jabatan], mitra.jabatan),
        ..baris([], [d. Alamat], mitra.alamat),
      )
    } else { () },
    ..baris([6.], [Biaya penelitian], []),
    ..biaya.enumerate().map(((i, (sumber, nilai))) => baris([], [#("abcdefgh".at(i)). #sumber], rupiah(nilai))).flatten(),
    ..baris([], [*Jumlah*], strong(rupiah(biaya.map(b => b.at(1)).sum(default: 0)))),
  )
  v(1.5em)
  grid(
    columns: (1fr, 1fr),
    column-gutter: 2em,
    row-gutter: 0.4em,
    [Mengetahui,], [#p.tempat-tanggal],
    p.mengetahui.jabatan, [Ketua Tim],
    v(2cm), v(2cm),
    underline(p.mengetahui.nama), underline(k.nama),
    [NIP/NIPH. #p.mengetahui.nip], [NIP/NIPH. #k.nip],
  )
  v(1.2em)
  align(center, block({
    set align(center)
    [Menyetujui, \ Kepala LPPM ITK]
    v(2.2cm)
    underline(p.kepala-lppm.nama)
    linebreak()
    [NIP. #p.kepala-lppm.nip]
  }))
})

// ---------------------------------------------------------
// Templat utama
// ---------------------------------------------------------

/// jenis: "PROPOSAL PENELITIAN", "LAPORAN KEMAJUAN PENELITIAN", atau
/// "LAPORAN AKHIR PENELITIAN".
#let dokumen-penelitian(jenis: "PROPOSAL PENELITIAN", data: (:), pengesahan: none, body) = {
  set document(title: data.judul, author: data.tim.map(o => o.nama))
  set page(
    paper: "a4",
    margin: 2.54cm,
    footer: context align(right, counter(page).display()),
  )
  set text(font: font-utama, size: 12pt, lang: "id", region: "ID")
  set par(justify: true, leading: 0.78em, spacing: 1.1em)
  set heading(numbering: (..n) => {
    let n = n.pos()
    if n.len() == 1 { "BAB " + str(n.first()) + "." } else { n.map(str).join(".") }
  })
  show heading.where(level: 1): it => block(width: 100%, above: 2em, below: 1em, {
    set align(center)
    set text(size: 12pt, weight: "bold")
    if it.numbering != none { counter(heading).display(it.numbering) + " " }
    upper(it.body)
  })
  show heading.where(level: 2): it => block(above: 1.4em, below: 0.8em, {
    set text(size: 12pt, weight: "bold")
    if it.numbering != none { counter(heading).display(it.numbering) + h(0.6em) }
    it.body
  })
  show heading.where(level: 3): it => block(above: 1.2em, below: 0.7em, {
    set text(size: 12pt, weight: "bold", style: "italic")
    if it.numbering != none { counter(heading).display(it.numbering) + h(0.6em) }
    it.body
  })
  set figure(supplement: [Gambar])
  show figure.where(kind: table): set figure(supplement: [Tabel])
  show figure.where(kind: table): set figure.caption(position: top)
  show figure.caption: set text(size: 11pt)
  set table(stroke: 0.5pt + black)
  show table: set par(justify: false, leading: 0.6em)
  show figure: set par(justify: false)
  set list(indent: 1em)
  set enum(indent: 1em)

  sampul(jenis, data)
  if pengesahan != none { halaman-pengesahan(jenis, data, pengesahan) }
  counter(page).update(1)
  align(center, text(weight: "bold", jenis))
  body
}
