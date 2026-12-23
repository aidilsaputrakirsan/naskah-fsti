// =========================================================
// lppm-itk.typ: gaya dokumen LPPM Institut Teknologi Kalimantan (format 2026)
// Dipakai oleh template Proposal, Laporan Kemajuan, dan Laporan Akhir untuk
// Penelitian maupun Pengabdian kepada Masyarakat di Naskah FSTI ITK. Biasanya
// file ini tidak perlu diubah: isi dokumen ada di main.typ.
//
// Format: A4, margin 2,54 cm, Times New Roman 12 pt (diganti Liberation Serif,
// ukuran hurufnya identik), spasi 1,15, sitasi Vancouver.
// =========================================================

#let font-utama = "Liberation Serif"

// "penelitian" atau "pengabdian"; diatur oleh dokumen-lppm.
#let kegiatan-lppm = state("kegiatan-lppm", "penelitian")

#let nama-kegiatan(k) = if k == "pengabdian" { "pengabdian kepada masyarakat" } else { "penelitian" }
#let judul-kegiatan(k) = if k == "pengabdian" { "Pengabdian kepada Masyarakat" } else { "Penelitian" }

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

// Tempat gambar sementara; ganti dengan image("berkas.png", width: 80%).
#let kotak-gambar(keterangan, tinggi: 5cm) = block(
  width: 80%,
  height: tinggi,
  stroke: (paint: luma(150), dash: "dashed"),
  align(center + horizon, text(size: 10pt, fill: luma(90), keterangan)),
)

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
#let jadwal(jumlah-bulan: 12, kolom-kegiatan: [Tahap Kegiatan], kolom-bulan: [Bulan ke-], ..kegiatan) = {
  let bulan = range(1, jumlah-bulan + 1)
  set text(size: 11pt)
  block(breakable: false, table(
    columns: (2.2em, 1fr, ..((1.6em,) * jumlah-bulan)),
    inset: (x: 3pt, y: 5pt),
    align: (x, y) => if x == 1 { left + horizon } else { center + horizon },
    table.header(
      table.cell(rowspan: 2, sel-kepala[No]),
      table.cell(rowspan: 2, sel-kepala(kolom-kegiatan)),
      table.cell(colspan: jumlah-bulan, sel-kepala(kolom-bulan)),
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
// Anggaran
//
// Komponen dan batas persentase mengikuti jenis kegiatan. Setiap baris
// rincian berbentuk:
//   ("Uraian", banyak, "satuan", harga-satuan)                 atau
//   ("Tim", orang, minggu/bulan, bulan kerja, jam/minggu, tarif/jam)
// Bentuk kedua dipakai untuk honorarium dan upah tim; jumlahnya
// orang × minggu/bulan × bulan kerja × jam/minggu × tarif/jam.
// Jumlah, subtotal, total, dan batas persentase dihitung otomatis.
// ---------------------------------------------------------

#let komponen-lppm = (
  penelitian: (
    (kunci: "bahan", nama: "Bahan Habis Pakai", sptb: "Biaya Bahan", rekap: "Bahan"),
    (kunci: "pengumpulan-data", nama: "Pengumpulan Data", sptb: "Biaya Pengumpulan Data", rekap: "Pengumpulan Data"),
    (kunci: "analisis-data", nama: "Analisis Data", sptb: "Biaya Analisis Data", rekap: "Analisis Data"),
    (kunci: "sewa-peralatan", nama: "Sewa Peralatan", sptb: "Biaya Sewa Peralatan", rekap: "Sewa Peralatan"),
    (kunci: "luaran", nama: "Biaya Luaran", sptb: "Biaya Luaran", rekap: "Biaya Luaran", maks: 30),
    (kunci: "honorarium", nama: "Biaya Honorarium Tim Peneliti", sptb: "Biaya Honorarium", rekap: "Biaya Honorarium Tim Peneliti", maks: 25),
  ),
  pengabdian: (
    (kunci: "upah-jasa", nama: "Biaya Upah dan Jasa", sptb: "Biaya Upah dan Jasa", rekap: "Biaya Upah dan Jasa", maks: 10),
    (kunci: "teknologi-inovasi", nama: "Biaya Teknologi dan Inovasi", sptb: "Biaya Teknologi dan Inovasi", rekap: "Biaya Teknologi dan Inovasi", min: 50, maks: 90),
    (kunci: "pelatihan", nama: "Biaya Pelatihan", sptb: "Biaya Pelatihan", rekap: "Biaya Pelatihan", maks: 20),
    (kunci: "perjalanan", nama: "Biaya Perjalanan", sptb: "Biaya Perjalanan", rekap: "Biaya Perjalanan", maks: 15),
    (kunci: "luaran", nama: "Biaya Luaran", sptb: "Biaya Luaran", rekap: "Biaya Luaran", maks: 15),
  ),
)

#let batas-teks(k) = {
  let mn = k.at("min", default: none)
  let mx = k.at("maks", default: none)
  if mn != none and mx != none { " (" + str(mn) + "%-" + str(mx) + "%)" } else if mx != none { " (maksimal " + str(mx) + "%)" } else { "" }
}

#let jumlah-baris(b) = if b.len() == 6 { b.at(1) * b.at(2) * b.at(3) * b.at(4) * b.at(5) } else if b.len() == 2 { b.at(1) } else { b.at(1) * b.at(3) }
#let jumlah-rincian(baris) = baris.map(jumlah-baris).sum(default: 0)

#let persen-teks(x) = str(calc.round(x, digits: 1)).replace(".", ",")

#let kotak-peringatan(isi) = block(
  fill: rgb("#FDECEA"),
  stroke: rgb("#C62828"),
  inset: 8pt,
  width: 100%,
  breakable: false,
  text(fill: rgb("#C62828"), isi),
)

#let tabel-rincian(baris) = {
  set text(size: 11pt)
  let model-tim = baris.len() > 0 and baris.first().len() == 6
  let subtotal(n) = (table.cell(colspan: n, align: right, strong(emph[Sub total])), strong(ribuan(jumlah-rincian(baris))))
  if model-tim {
    table(
      columns: (2.2em, 1fr, 4.4em, 4.4em, 3.8em, 4.4em, 4.8em, 6.4em),
      inset: 4pt,
      align: (x, y) => if x == 1 { left + horizon } else if x == 0 { center + horizon } else { right + horizon },
      table.header(..("No", "Tim", "Jumlah (Orang)", "Minggu/ Bulan", "Bulan Kerja", "Jam/ Minggu", "Tarif/ Jam", "Jumlah (Rp)").map(h => sel-kepala(text(size: 10pt, h)))),
      ..baris.enumerate().map(((i, b)) => {
        let (tim, orang, mpb, bulan, jpm, tarif) = b
        ([#(i + 1)], tim, [#orang], [#mpb], [#bulan], [#jpm], ribuan(tarif), ribuan(jumlah-baris(b)))
      }).flatten(),
      ..subtotal(7),
    )
  } else {
    table(
      columns: (2.2em, 1fr, 4em, 5.4em, 6.5em, 7em),
      inset: 5pt,
      align: (x, y) => if x in (1, 3) { left + horizon } else if x == 0 { center + horizon } else { right + horizon },
      table.header(..("No", "Uraian", "Banyak", "Satuan", "Harga Satuan (Rp)", "Jumlah (Rp)").map(sel-kepala)),
      ..baris.enumerate().map(((i, b)) => {
        let (uraian, banyak, satuan, harga) = b
        ([#(i + 1)], uraian, [#banyak], satuan, ribuan(harga), ribuan(banyak * harga))
      }).flatten(),
      ..subtotal(5),
    )
  }
}

// Peringatan bila suatu komponen keluar dari batas persentasenya.
#let cek-batas(komponen, rincian) = {
  let total = komponen.map(k => jumlah-rincian(rincian.at(k.kunci, default: ()))).sum(default: 0)
  if total == 0 { return }
  for k in komponen {
    let persen = jumlah-rincian(rincian.at(k.kunci, default: ())) / total * 100
    let mn = k.at("min", default: none)
    let mx = k.at("maks", default: none)
    if mx != none and persen > mx {
      kotak-peringatan[*Perhatian:* #k.nama #persen-teks(persen)% dari total anggaran, melebihi batas #mx%.]
    }
    if mn != none and persen < mn {
      kotak-peringatan[*Perhatian:* #k.nama #persen-teks(persen)% dari total anggaran, kurang dari batas minimal #mn%.]
    }
  }
}

/// Rincian anggaran per komponen, mis. untuk lampiran justifikasi anggaran
/// dan form revisi. Contoh: rincian-anggaran((bahan: (("Kertas A4", 5, "rim", 55000),)))
#let rincian-anggaran(rincian, rekap: true) = context {
  let komponen = komponen-lppm.at(kegiatan-lppm.get())
  for (i, k) in komponen.enumerate() {
    block(above: 1.2em, below: 0.6em, sticky: true)[#(i + 1). #k.nama#batas-teks(k)]
    tabel-rincian(rincian.at(k.kunci, default: ()))
  }
  if rekap {
    let total = komponen.map(k => jumlah-rincian(rincian.at(k.kunci, default: ()))).sum(default: 0)
    v(1em)
    block(breakable: false, table(
      columns: (1fr, 4em, 8em),
      inset: 5pt,
      align: (x, y) => if x == 0 { left } else { right },
      table.header(sel-kepala[Komponen], sel-kepala[%], sel-kepala[Jumlah (Rp)]),
      ..komponen.map(k => {
        let j = jumlah-rincian(rincian.at(k.kunci, default: ()))
        (k.nama + batas-teks(k), if total > 0 { persen-teks(j / total * 100) } else [0], ribuan(j))
      }).flatten(),
      strong[Total Anggaran (Rp)], [100], strong(ribuan(total)),
    ))
    cek-batas(komponen, rincian)
  }
}
#let justifikasi-anggaran(rincian) = rincian-anggaran(rincian)

/// Tabel anggaran ringkas (total per komponen) untuk isi proposal.
#let ringkasan-anggaran(rincian) = context {
  let komponen = komponen-lppm.at(kegiatan-lppm.get())
  let total = komponen.map(k => jumlah-rincian(rincian.at(k.kunci, default: ()))).sum(default: 0)
  table(
    columns: (2.2em, 1fr, 9em),
    inset: 5pt,
    align: (x, y) => if x == 2 { right + horizon } else if x == 0 { center + horizon } else { left + horizon },
    table.header(sel-kepala[No], sel-kepala[Uraian], sel-kepala[Jumlah (Rp)]),
    ..komponen.enumerate().map(((i, k)) => ([#(i + 1)], k.nama + batas-teks(k), ribuan(jumlah-rincian(rincian.at(k.kunci, default: ()))))).flatten(),
    table.cell(colspan: 2, align: right, strong[Jumlah (Rp)]), strong(ribuan(total)),
  )
  cek-batas(komponen, rincian)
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

#let kotak-meterai = box(stroke: 0.5pt + luma(120), inset: 6pt, text(size: 9pt, fill: luma(90))[Meterai \ Rp10.000])

// Tanda tangan dengan meterai, rata kiri di dalam blok kanan.
#let ttd-meterai(tempat-tanggal, sapaan, nama, nip: none, lebar: 6.5cm) = align(right, block(width: lebar, breakable: false, {
  set align(left)
  set par(justify: false)
  if tempat-tanggal != none { tempat-tanggal; linebreak() }
  if sapaan != none { sapaan }
  v(0.4cm)
  kotak-meterai
  v(0.4cm)
  underline(nama)
  if nip != none { linebreak(); [NIP/NIPH. #nip] }
}))

#let baris-isian(..pasangan, lebar-label: 12em) = {
  set par(justify: false)
  grid(
    columns: (lebar-label, 0.8em, 1fr),
    row-gutter: 0.6em,
    ..pasangan.pos().map(((label, isi)) => (label, [:], isi)).flatten(),
  )
}

// ---------------------------------------------------------
// Lampiran proposal
// ---------------------------------------------------------

/// Susunan organisasi tim pengusul. Setiap baris:
/// ([Nama lengkap], [Prodi/Jurusan], [Bidang keahlian dan tugas], jam-per-minggu)
#let susunan-tim(..baris) = context {
  strong[Organisasi Tim Pengusul (termasuk kompetensi dan tanggung jawab)]
  v(0.3em)
  tabel-bernomor(
    kepala: ([Nama Lengkap], [Program Studi/ Jurusan], [Bidang Keahlian dan Tugas dalam #judul-kegiatan(kegiatan-lppm.get())], [Alokasi Waktu (Jam/ minggu)]),
    lebar: (1.3fr, 1.1fr, 2fr, 2.2cm),
    ..baris.pos().map(b => (b.at(0), b.at(1), b.at(2), align(center)[#b.at(3)])),
  )
}

/// Biodata ketua atau anggota (format LPPM: identitas A, riwayat pendidikan B,
/// pengalaman C–J). Daftar pengalaman yang kosong tetap ditampilkan.
#let biodata(o, judul: [Identitas Diri Ketua], nomor: 1, tempat-tanggal: [Balikpapan, ...]) = {
  set text(size: 11pt)
  set par(justify: false)
  let kosong(n) = ([],) * n
  let tabel-pengalaman(judul-bagian, kepala, lebar, data) = {
    v(0.8em)
    block(sticky: true, strong(judul-bagian))
    tabel-bernomor(
      kepala: kepala,
      lebar: lebar,
      ..if data.len() == 0 { (kosong(kepala.len()),) } else { data.map(b => b.map(x => [#x])) },
    )
  }
  strong[#nomor. #judul]
  v(0.3em)
  let cek(x) = if x { [☑] } else { [☐] }
  let lulusan = o.at("lulusan", default: (s1: 0, s2: 0, s3: 0))
  table(
    columns: (2em, 5.2cm, 1fr),
    inset: 4pt,
    align: (x, y) => if x == 0 { center } else { left },
    [1], [Nama Lengkap], o.nama,
    [2], [Jenis Kelamin], o.at("jenis-kelamin", default: []),
    [3], [Jabatan Fungsional], o.at("jabatan", default: []),
    [4], [NIP/NIPH], o.at("nip", default: []),
    [5], [NIDN], o.at("nidn", default: []),
    [], [Link Google Scholar], o.at("scholar", default: []),
    [], [Akun SINTA / Kedaireka\*], [SINTA #cek(o.at("sinta", default: false)) #h(2em) Kedaireka #cek(o.at("kedaireka", default: false))],
    [6], [Tempat dan Tanggal Lahir], o.at("ttl", default: []),
    [7], [Alamat Email], o.at("email", default: []),
    [8], [Nomor Telp./HP], o.at("hp", default: []),
    [9], [Alamat Kantor], o.at("alamat-kantor", default: []),
    [10], [Nomor Telp./Fax], o.at("telp-kantor", default: []),
    [11], [Lulusan yang telah Dihasilkan], [S-1: #lulusan.s1 orang; S-2: #lulusan.s2 orang; S-3: #lulusan.s3 orang],
    [12], [Matakuliah yang diampu], o.at("matakuliah", default: ()).map(m => [#m]).join([; ]),
  )
  text(size: 9pt)[\*Centang jika sudah membuat akun tersebut.]

  v(0.8em)
  block(sticky: true, strong[B. Riwayat Pendidikan])
  let p = o.at("pendidikan", default: (:))
  let jenjang = ("s1", "s2", "s3")
  let isi(j, i) = p.at(j, default: ("", "", "", "", "")).at(i)
  table(
    columns: (3.6cm, 1fr, 1fr, 1fr),
    inset: 4pt,
    table.header([], sel-kepala[S-1], sel-kepala[S-2], sel-kepala[S-3]),
    ..([Nama Perguruan Tinggi], [Bidang Ilmu], [Tahun Masuk/Lulus], [Judul TA], [Nama Promotor])
      .enumerate()
      .map(((i, label)) => (label, ..jenjang.map(j => [#isi(j, i)])))
      .flatten(),
  )

  tabel-pengalaman([C. Pengalaman Penelitian dalam 5 Tahun Terakhir], ([Tahun], [Judul Penelitian], [Sumber Dana], [Jml (Juta Rp)]), (3.4em, 1fr, 2.6cm, 2cm), o.at("penelitian", default: ()))
  tabel-pengalaman([D. Pengalaman Pengabdian kepada Masyarakat dalam 5 Tahun Terakhir], ([Tahun], [Judul Pengabdian], [Sumber Dana], [Jml (Juta Rp)]), (3.4em, 1fr, 2.6cm, 2cm), o.at("pengabdian", default: ()))
  tabel-pengalaman([E. Pengalaman Penulisan Artikel Ilmiah dalam Jurnal dalam 5 Tahun Terakhir], ([Tahun], [Judul Artikel], [Volume/ Nomor], [Nama Jurnal]), (3.4em, 1fr, 2.2cm, 3cm), o.at("artikel", default: ()))
  tabel-pengalaman([F. Pengalaman Penyampaian Makalah secara Oral pada Pertemuan/Seminar Ilmiah dalam 5 Tahun Terakhir], ([Judul Artikel], [Penyelenggara], [Tempat dan Tanggal]), (1fr, 3.4cm, 3.4cm), o.at("makalah", default: ()))
  tabel-pengalaman([G. Pengalaman Penulisan Buku dalam 5 Tahun Terakhir], ([Judul Buku], [Tahun], [Jumlah Halaman], [Penerbit]), (1fr, 3.4em, 2.2cm, 3cm), o.at("buku", default: ()))
  tabel-pengalaman([H. Pengalaman Perolehan HKI dalam 5–10 Tahun Terakhir], ([Judul/Tema HKI], [Tahun], [Jenis], [Nomor P/ID]), (1fr, 3.4em, 2.4cm, 3cm), o.at("hki", default: ()))
  tabel-pengalaman([I. Pengalaman Merumuskan Kebijakan Publik/Rekayasa Sosial dalam 5 Tahun Terakhir], ([Judul/Tema/Jenis Rekayasa Sosial yang Telah Diterapkan], [Tahun], [Tempat Penerapan], [Respons Masyarakat]), (1fr, 3.4em, 2.8cm, 2.8cm), o.at("kebijakan", default: ()))
  tabel-pengalaman([J. Penghargaan yang Pernah Diraih dalam 10 Tahun Terakhir], ([Jenis Penghargaan], [Institusi Pemberi Penghargaan], [Tahun]), (1fr, 1fr, 3.4em), o.at("penghargaan", default: ()))

  v(1em)
  align(right, block(width: 6.5cm, breakable: false, {
    set align(left)
    tempat-tanggal
    linebreak()
    [Yang menyatakan,]
    v(1.8cm)
    underline(o.nama)
    linebreak()
    [NIP/NIPH. #o.at("nip", default: "")]
  }))
}

/// Surat pernyataan orisinalitas ketua tim pengusul.
#let surat-pernyataan-ketua(data, ketua, tahun-anggaran: none, tempat-tanggal: [Balikpapan, ...]) = {
  align(center, strong[SURAT PERNYATAAN KETUA TIM PENGUSUL])
  v(1em)
  [Yang bertanda tangan di bawah ini:]
  v(0.3em)
  baris-isian(([Nama], ketua.nama), ([NIP/NIPH], ketua.nip), ([Program Studi], ketua.prodi), lebar-label: 8em)
  v(0.6em)
  let tahun = if tahun-anggaran == none { data.tahun } else { tahun-anggaran }
  [Dengan ini menyatakan bahwa proposal saya dengan judul *"#data.judul"* yang diusulkan dalam Program Pendanaan Penelitian dan Pengabdian kepada Masyarakat ITK tahun anggaran #tahun bersifat orisinal dan belum pernah dibiayai oleh lembaga/sumber dana lain.]
  parbreak()
  [Bilamana di kemudian hari ditemukan ketidaksesuaian dengan pernyataan ini, saya bersedia dituntut dan diproses sesuai dengan ketentuan yang berlaku.]
  parbreak()
  [Demikian pernyataan ini dibuat dengan sesungguhnya dan dengan sebenar-benarnya.]
  v(1em)
  ttd-meterai(tempat-tanggal, [Yang menyatakan,], ketua.nama, nip: ketua.nip)
}

/// Surat pernyataan kesediaan mitra.
/// mitra: (nama, jabatan, identitas, instansi, alamat)
#let surat-kesediaan-mitra(data, mitra, ketua: "", skema: "", jangka-waktu: "", peran: [], tempat-tanggal: [..., ...]) = context {
  let k = kegiatan-lppm.get()
  align(center, strong[SURAT PERNYATAAN KESEDIAAN \ MITRA #upper(if k == "pengabdian" { "pengabdian masyarakat" } else { "penelitian" })])
  v(1em)
  [Yang bertanda tangan di bawah ini kami:]
  v(0.3em)
  baris-isian(
    ([Nama], mitra.nama),
    ([Jabatan], mitra.jabatan),
    ([Identitas (NIK/NIP/KTP)], mitra.identitas),
    ([Mewakili instansi], mitra.instansi),
    ([Alamat instansi], mitra.alamat),
  )
  v(0.6em)
  [menyatakan kesediaan instansi kami untuk bekerja sama sebagai mitra dalam kegiatan #nama-kegiatan(k) dengan tim pengusul dari ITK sebagai berikut:]
  v(0.3em)
  baris-isian(
    ([Judul #if k == "pengabdian" [kegiatan] else [penelitian]], data.judul),
    ([Ketua Tim dari ITK], ketua),
    ([Skema / Sumber Dana], skema),
    ([Jangka Waktu Kegiatan], jangka-waktu),
  )
  v(0.6em)
  [dan bahwa instansi kami bersedia untuk memenuhi peran/tugas/kontribusi sebagai mitra #nama-kegiatan(k) sebagai berikut: #peran]
  parbreak()
  [Surat pernyataan ini kami buat dengan sebenarnya untuk digunakan seperlunya.]
  v(1em)
  ttd-meterai(tempat-tanggal, [Yang membuat pernyataan,], mitra.nama)
}

/// Daftar mahasiswa terlibat. Setiap baris: ([Nama], [NIM / Prodi]) atau,
/// untuk penelitian, ([Nama], [NIM / Prodi], [Judul TA]).
#let daftar-mahasiswa(..baris) = context {
  let k = kegiatan-lppm.get()
  let penelitian = k == "penelitian"
  align(center, text(size: 11pt)[Tabel Daftar Mahasiswa yang Terlibat Kegiatan #judul-kegiatan(k)])
  v(0.3em)
  if penelitian {
    tabel-bernomor(
      kepala: ([Nama Mahasiswa], [NIM / Program Studi], [Judul Tugas Akhir (jika ada)]),
      lebar: (1.3fr, 1.3fr, 2fr),
      ..baris.pos(),
    )
  } else {
    tabel-bernomor(kepala: ([Nama Mahasiswa], [NIM / Program Studi]), lebar: (1.5fr, 1.5fr), ..baris.pos())
  }
  [_Keterangan: kegiatan #nama-kegiatan(k) melibatkan #if penelitian [maksimal 5] else [8--10] mahasiswa._]
}

// ---------------------------------------------------------
// Lampiran laporan
// ---------------------------------------------------------

/// Catatan harian. Setiap entri: ("tanggal", [kegiatan], [dokumentasi] atau none).
#let log-book(..entri) = context {
  align(center, text(size: 10pt)[Tabel Catatan Harian #judul-kegiatan(kegiatan-lppm.get())])
  v(0.3em)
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
#let _identitas-kontrak(data, k, kegiatan) = {
  [Yang bertanda tangan di bawah ini:]
  v(0.3em)
  baris-isian(([Nama], k.nama), ([NIP/NIPH], k.nip), ([Alamat], k.alamat), lebar-label: 6em)
  v(0.3em)
  [berdasarkan Surat Keputusan Nomor #k.nomor-sk tanggal #k.tanggal-sk dan Kontrak #judul-kegiatan(kegiatan) Nomor #k.nomor-kontrak tanggal #k.tanggal-kontrak mendapatkan anggaran #judul-kegiatan(kegiatan) dengan judul "#data.judul" sebesar #rupiah(k.nilai-kontrak) (#k.terbilang)]
}

/// Surat Pernyataan Tanggung Jawab Belanja (SPTB) 70% atau 100%.
/// rincian: per komponen, daftar ("Uraian", jumlah) atau baris rincian
/// anggaran biasa. Contoh: (bahan: (("Modul sensor", 1350000),), ...)
#let sptb(data, kontrak, persen: 70, rincian: (:), tempat-tanggal: [Balikpapan, ...]) = context {
  let keg = kegiatan-lppm.get()
  let komponen = komponen-lppm.at(keg)
  align(center, block({
    set par(justify: false)
    text(weight: "bold")[
      SURAT PERNYATAAN TANGGUNG JAWAB BELANJA \
      #upper(nama-kegiatan(keg)) #persen% \
      INSTITUT TEKNOLOGI KALIMANTAN \
      TAHUN #data.tahun
    ]
  }))
  v(0.8em)
  _identitas-kontrak(data, kontrak, keg)
  [, dengan ketentuan sebagai berikut:]
  let total = komponen.map(k => jumlah-rincian(rincian.at(k.kunci, default: ()))).sum(default: 0)
  enum(
    numbering: "1.",
    [Biaya kegiatan #nama-kegiatan(keg) di bawah ini meliputi:
      #v(0.2em)
      #table(
        columns: (2.2em, 1fr, 9em),
        inset: 5pt,
        align: (x, y) => if x == 2 { right + top } else if x == 0 { center + top } else { left + top },
        table.header(..([No], [Uraian], [Jumlah (Rp)]).map(sel-kepala)),
        ..komponen.enumerate().map(((i, k)) => {
          let daftar = rincian.at(k.kunci, default: ())
          (
            [#(i + 1)],
            [#strong(k.sptb) #for b in daftar [\ -- #b.first()]],
            ribuan(jumlah-rincian(daftar)),
          )
        }).flatten(),
        table.cell(colspan: 2, align: right, strong[Jumlah]), strong(ribuan(total)),
      )
      #if total > kontrak.nilai-kontrak {
        kotak-peringatan[*Perhatian:* jumlah #rupiah(total) melebihi nilai kontrak #rupiah(kontrak.nilai-kontrak). Jumlah tidak boleh melebihi nominal kontrak.]
      }],
    [Jumlah uang tersebut pada angka 1 dipergunakan untuk pelaksanaan kegiatan #nama-kegiatan(keg) sebagaimana tersebut di atas.],
    [Bersedia menyimpan dengan baik seluruh bukti pengeluaran belanja yang telah dilaksanakan.],
    [Bersedia untuk dilakukan pemeriksaan terhadap bukti-bukti pengeluaran oleh aparat pengawas fungsional pemerintah.],
    [Apabila di kemudian hari pernyataan yang saya buat ini mengakibatkan kerugian negara, saya bersedia dituntut penggantian kerugian negara sesuai dengan ketentuan peraturan perundang-undangan.],
  )
  [Demikian surat pernyataan ini dibuat dengan sebenarnya.]
  v(1em)
  ttd-meterai(tempat-tanggal, none, kontrak.nama, nip: kontrak.nip)
}

/// Rekap penggunaan anggaran (halaman lanskap). Setiap transaksi:
/// ("Uraian", "Penerima", "tanggal", jumlah, (pph21, pph22, pph23, ppn)).
#let rekap-anggaran(transaksi, judul: none, tempat-tanggal: [Balikpapan, ...], penanda-tangan: ()) = page(flipped: true, context {
  let komponen = komponen-lppm.at(kegiatan-lppm.get())
  if judul != none { heading(level: 2, numbering: none, judul) }
  set text(size: 10pt)
  align(center, strong[Tabel Rekap Penggunaan Anggaran])
  v(0.4em)
  let total = 0
  let baris = ()
  for k in komponen {
    let daftar = transaksi.at(k.kunci, default: ())
    for (i, t) in daftar.enumerate() {
      let (uraian, penerima, tanggal, jumlah, pajak) = t
      baris.push(([#(i + 1)], uraian, penerima, tanggal, ribuan(jumlah), ..pajak.map(ribuan)))
    }
    let sub = daftar.map(t => t.at(3)).sum(default: 0)
    total += sub
    baris.push((table.cell(colspan: 4, strong[Sub Total #k.rekap]), strong(ribuan(sub)), [], [], [], []))
  }
  table(
    columns: (2em, 1fr, 4.8cm, 2.2cm, 2.6cm, 1.7cm, 1.7cm, 1.7cm, 1.7cm),
    inset: 3pt,
    align: (x, y) => if x >= 4 { right + horizon } else if x == 0 { center + horizon } else { left + horizon },
    table.header(
      ..([No], [Uraian], [Penerima], [Tanggal], [Jumlah (Rp)]).map(h => table.cell(rowspan: 2, sel-kepala(h))),
      table.cell(colspan: 4, sel-kepala[Pajak (Rp)]),
      ..([PPh 21], [PPh 22], [PPh 23], [PPN]).map(sel-kepala),
    ),
    ..baris.flatten(),
    table.cell(colspan: 4, strong[Total Pertanggungjawaban Keuangan]), strong(ribuan(total)), [], [], [], [],
  )
  v(0.8em)
  block(breakable: false, {
    align(right, tempat-tanggal)
    v(0.2em)
    grid(
      columns: (1fr,) * calc.max(penanda-tangan.len(), 1),
      column-gutter: 1em,
      ..penanda-tangan.map(o => ttd(o, ruang: 1.5cm)),
    )
  })
})

/// Form usulan revisi perubahan anggaran: semula dan menjadi memakai format
/// rincian yang sama dengan justifikasi-anggaran.
#let form-revisi-anggaran(data, kontrak, semula: (:), menjadi: (:), tempat-tanggal: [Balikpapan, ...], mengetahui: ()) = context {
  let keg = kegiatan-lppm.get()
  let komponen = komponen-lppm.at(keg)
  set par(justify: true)
  align(center, text(size: 13pt, weight: "bold")[FORM USULAN REVISI PERUBAHAN ANGGARAN #upper(nama-kegiatan(keg))])
  v(0.8em)
  _identitas-kontrak(data, kontrak, keg)
  [. Dengan ini kami mengajukan usulan revisi perubahan anggaran kegiatan #nama-kegiatan(keg) dengan rincian sebagai berikut:]
  let total(r) = komponen.map(k => jumlah-rincian(r.at(k.kunci, default: ()))).sum(default: 0)
  v(0.6em)
  block(sticky: true, strong[Semula])
  rincian-anggaran(semula, rekap: false)
  align(right, strong[Total semula: #rupiah(total(semula))])
  v(0.6em)
  block(sticky: true, strong[Menjadi])
  rincian-anggaran(menjadi, rekap: false)
  align(right, strong[Total menjadi: #rupiah(total(menjadi))])
  if total(semula) != total(menjadi) {
    kotak-peringatan[*Perhatian:* total anggaran semula (#rupiah(total(semula))) berbeda dengan total menjadi (#rupiah(total(menjadi))).]
  }
  cek-batas(komponen, menjadi)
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
// Lampiran khusus laporan akhir pengabdian kepada masyarakat
// ---------------------------------------------------------

/// Berita acara serah terima barang kepada mitra.
/// barang: (("Nama barang", jumlah, harga-satuan), ...)
#let berita-acara-serah-terima(
  nomor: "...",
  hari-tanggal: [... tanggal ...],
  skema: "...",
  tahun: 2026,
  penyerah: (nama: "", jabatan: "", alamat: "", nip: ""),
  penerima: (nama: "", jabatan: "", alamat: "", nip: ""),
  barang: (),
  kepala-lppm: (nama: "", nip: ""),
  kop: none,
) = {
  set text(size: 11pt)
  if kop == none {
    block(width: 100%, inset: 10pt, stroke: (paint: luma(150), dash: "dashed"), align(center, text(fill: luma(90), size: 10pt)[Tempel kop surat ITK di sini (s.itk.ac.id/kopsurat) \ lalu isi `kop: image("kop-itk.png", width: 100%)`]))
  } else { kop }
  v(0.6em)
  align(center)[*BERITA ACARA SERAH TERIMA* \ Nomor: #nomor]
  v(0.6em)
  [Pada hari ini #hari-tanggal bertempat di Kantor Lembaga Penelitian dan Pengabdian kepada Masyarakat (LPPM) telah terjadi penyerahan/penerimaan barang sesuai dengan surat perjanjian penugasan dalam rangka pelaksanaan pengabdian kepada masyarakat skema #skema tahun #tahun antara:]
  v(0.3em)
  baris-isian(([Nama Ketua], penyerah.nama), ([Jabatan], penyerah.jabatan), ([Alamat], penyerah.alamat), lebar-label: 7em)
  [selaku penanggung jawab perseorangan sebagai pihak yang menyerahkan, dan]
  v(0.3em)
  baris-isian(([Nama], penerima.nama), ([Jabatan], penerima.jabatan), ([Alamat], penerima.alamat), lebar-label: 7em)
  [sebagai pihak yang menerima barang. Daftar rincian barang sebagai berikut:]
  v(0.3em)
  let total = barang.map(b => b.at(1) * b.at(2)).sum(default: 0)
  table(
    columns: (2.2em, 1fr, 3cm, 3.4cm, 3.4cm),
    inset: 5pt,
    align: (x, y) => if x == 1 { left } else if x == 0 { center } else { right },
    table.header(..([No], [Nama Barang], [Jumlah Barang], [Harga Satuan (Rp)], [Total Harga (Rp)]).map(sel-kepala)),
    ..barang.enumerate().map(((i, (nama, jumlah, harga))) => ([#(i + 1)], nama, [#jumlah], ribuan(harga), ribuan(jumlah * harga))).flatten(),
    table.cell(colspan: 4, align: right, strong[Jumlah Total Harga (Rp)]), strong(ribuan(total)),
  )
  v(1em)
  block(breakable: false, {
    let kolom(sapaan, nama, nip) = {
      set par(justify: false)
      sapaan
      v(1.8cm)
      underline(nama)
      linebreak()
      nip
    }
    grid(
      columns: (1fr, 1fr),
      column-gutter: 2em,
      kolom([Yang menerima,], penerima.nama, [NIP/NIK. #penerima.at("nip", default: "")]),
      kolom([Yang menyerahkan,], penyerah.nama, [NIP/NIPH. #penyerah.at("nip", default: "")]),
    )
    v(0.8em)
    align(center)[Mengetahui, \ Kepala LPPM ITK #v(1.8cm) #underline(kepala-lppm.nama) \ NIP. #kepala-lppm.nip]
  })
}

/// Form identifikasi Teknologi Tepat Guna (TTG).
#let identifikasi-ttg(
  nama-alat: [],
  deskripsi: [],
  manfaat: [],
  pembuat: [],
  judul-kegiatan: [],
  skema: [],
  prodi-ketua: [],
  bahan: [],
  ketua: (nama: "", nip: ""),
  tempat-tanggal: [Balikpapan, ... 2026],
) = {
  align(center, strong[IDENTIFIKASI TEKNOLOGI TEPAT GUNA (TTG)])
  v(0.6em)
  table(
    columns: (5.2cm, 0.8em, 1fr),
    stroke: none,
    inset: (x: 3pt, y: 6pt),
    [Nama Alat/Judul TTG], [:], nama-alat,
    [Deskripsi Singkat], [:], deskripsi,
    [Fungsi/Manfaat dan Keunggulan TTG], [:], manfaat,
    [Nama Ketua dan Anggota Pembuat TTG], [:], pembuat,
    [Judul Kegiatan Pengabdian kepada Masyarakat (sesuai kontrak LPPM)], [:], judul-kegiatan,
    [Skema Pengabdian], [:], skema,
    [Program Studi Ketua], [:], prodi-ketua,
    [Bahan Baku/Spesifikasi], [:], bahan,
  )
  v(1em)
  align(right, block(width: 6.5cm, breakable: false, {
    set align(left)
    tempat-tanggal
    linebreak()
    [Ketua Pelaku TTG]
    v(1.8cm)
    underline(ketua.nama)
    linebreak()
    [NIP/NIPH. #ketua.nip]
  }))
}

#let pertanyaan-kuesioner-baku = (
  ([Indikator Perencanaan], (
    [Sosialisasi kegiatan membantu mitra memahami program pengabdian kepada masyarakat (PkM) yang akan dilaksanakan oleh tim pelaksana.],
    [Materi sosialisasi kegiatan yang disajikan jelas dan mudah dipahami.],
    [Identifikasi masalah yang dilaksanakan sebelum kegiatan PkM dirumuskan telah sesuai dengan kebutuhan mitra.],
  )),
  ([Indikator Pelaksanaan], (
    [Tim pelaksana memberikan pelayanan atau program sesuai dengan kebutuhan mitra.],
    [Setiap keluhan/pertanyaan/permasalahan yang diajukan dapat ditindaklanjuti dengan baik oleh tim pelaksana.],
    [Materi pengabdian/pelatihan yang disampaikan jelas dan mudah dipahami.],
    [Tim pelaksana melakukan kunjungan lapangan secara bertahap dan berkesinambungan.],
  )),
  ([Evaluasi], (
    [Hasil pengabdian sesuai dengan solusi yang diharapkan oleh mitra.],
    [Jika kegiatan ini diselenggarakan kembali, saya bersedia untuk berpartisipasi/terlibat.],
    [Keberlanjutan program berupa penggunaan alat TTG atau materi dapat tetap digunakan/dilaksanakan meskipun kegiatan pengabdian sudah selesai.],
  )),
)

/// Contoh kuesioner mitra. Pertanyaan dapat diganti lewat `pertanyaan`:
/// ((judul-kelompok, (pernyataan, ...)), ...).
#let kuesioner-mitra(pertanyaan: pertanyaan-kuesioner-baku) = {
  align(center, strong[FORM KUESIONER MITRA PENGABDIAN])
  v(0.6em)
  strong[A. Identitas]
  v(0.3em)
  baris-isian(
    ([Nama Lengkap], box(width: 100%, repeat[.])),
    ([Kedudukan], box(width: 100%, repeat[.])),
    ([Asal Instansi/Kelurahan/ Kecamatan/RT], box(width: 100%, repeat[.])),
  )
  v(0.8em)
  set text(size: 10.5pt)
  let n = 0
  let baris = ()
  for (kelompok, daftar) in pertanyaan {
    baris.push((table.cell(colspan: 6, fill: luma(245), strong(kelompok)),))
    for p in daftar {
      n += 1
      baris.push(([#n], p, [], [], [], []))
    }
  }
  table(
    columns: (2.2em, 1fr, 1.6cm, 1.4cm, 1.4cm, 1.6cm),
    inset: 4pt,
    align: (x, y) => if x == 1 { left + horizon } else { center + horizon },
    table.header(..([No], [Pernyataan], [Sangat Sesuai], [Sesuai], [Cukup], [Kurang Sesuai]).map(sel-kepala)),
    ..baris.flatten(),
    [#(n + 1)], table.cell(colspan: 5)[Bagaimana pendapat mitra tentang kegiatan pengabdian kepada masyarakat yang telah dilaksanakan? #v(1.6cm)],
    [#(n + 2)], table.cell(colspan: 5)[Saran mitra untuk kegiatan pengabdian kepada masyarakat selanjutnya: #v(1.6cm)],
  )
}

// ---------------------------------------------------------
// Sampul
// ---------------------------------------------------------

// "LAPORAN AKHIR PENGABDIAN KEPADA MASYARAKAT" -> ("LAPORAN AKHIR", "PENGABDIAN KEPADA MASYARAKAT")
#let pisah-jenis(jenis) = {
  for akhir in ("PENGABDIAN KEPADA MASYARAKAT", "PENELITIAN") {
    if jenis.ends-with(akhir) and jenis != akhir { return (jenis.slice(0, jenis.len() - akhir.len()).trim(), akhir) }
  }
  (jenis, none)
}

// Judul sampul: pengabdian ditulis dua baris seperti format LPPM.
#let jenis-dua-baris(jenis) = {
  let (depan, akhir) = pisah-jenis(jenis)
  if akhir == "PENGABDIAN KEPADA MASYARAKAT" [#depan \ #akhir] else { jenis }
}

#let sampul(jenis, data, kegiatan) = page(footer: none, {
  set align(center)
  set par(justify: false, leading: 0.6em)
  if data.at("sdgs", default: ()).len() > 0 {
    align(right, stack(dir: ltr, spacing: 6pt, ..data.sdgs.map(sdg-kotak)))
  }
  v(1.2cm)
  text(size: 14pt, weight: "bold", jenis-dua-baris(jenis))
  v(0.4cm)
  text(size: 11pt, {
    [Skema: #data.skema]
    if kegiatan == "penelitian" [ \ Tema Riset: #data.tema \ Topik Riset: #data.topik]
  })
  v(1fr)
  image("logo-itk.png", width: 8cm)
  v(1fr)
  text(size: 14pt, weight: "bold", upper(data.judul))
  v(1fr)
  [Tim #if kegiatan == "pengabdian" [Pengabdian] else [Peneliti]:]
  linebreak()
  for (i, orang) in data.tim.enumerate() {
    [#orang.nama (#orang.prodi)]
    if i == 0 { [ -- Ketua] }
    linebreak()
  }
  if data.at("nomor-surat-tugas", default: none) != none {
    v(0.5cm)
    [Sesuai Surat Penugasan Pelaksanaan #judul-kegiatan(kegiatan) No: #data.nomor-surat-tugas]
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

#let halaman-pengesahan(jenis, data, p, kegiatan) = page(footer: none, {
  set par(justify: false, leading: 0.7em)
  let fokus = p.at("fokus-riset", default: none)
  if fokus != none { align(center, strong[(#fokus)]); v(0.4em) }
  let (depan, akhir) = pisah-jenis(jenis)
  align(center, text(weight: "bold")[HALAMAN PENGESAHAN #depan #if akhir != none [\ #akhir]])
  v(0.5em)
  let k = p.ketua
  let mitra = p.at("mitra", default: none)
  let biaya = p.at("biaya", default: ())
  let pkm = kegiatan == "pengabdian"
  let label-judul = if jenis.starts-with("PROPOSAL") [Judul Proposal] else if pkm [Judul Kegiatan] else [Judul Penelitian]
  let baris(no, label, isi) = (no, label, if isi == none [] else [:], isi)
  grid(
    columns: (1.6em, 15em, 0.8em, 1fr),
    row-gutter: 0.55em,
    ..baris([1.], label-judul, data.judul),
    ..baris([2.], [Ketua Tim], none),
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
    ..baris([5.], if pkm [Mitra pengabdian] else [Mitra penelitian (jika ada)], if mitra == none { [--] } else { none }),
    ..if mitra != none {
      (
        ..baris([], [a. Nama instansi mitra], mitra.nama),
        ..baris([], [b. Nomor HP dan Email], mitra.kontak),
        ..baris([], [c. Jabatan], mitra.jabatan),
        ..baris([], [d. Alamat], mitra.alamat),
      )
    } else { () },
    ..baris([6.], if pkm [Biaya kegiatan pengabdian] else [Biaya penelitian], none),
    ..biaya.enumerate().map(((i, (sumber, nilai))) => baris([], [#("abcdefgh".at(i)). #sumber], rupiah(nilai))).flatten(),
    ..baris([], [*Jumlah*], strong(rupiah(biaya.map(b => b.at(1)).sum(default: 0)))),
  )
  v(1.2em)
  grid(
    columns: (1fr, 1fr),
    column-gutter: 2em,
    row-gutter: 0.4em,
    [Mengetahui,], [#p.tempat-tanggal],
    p.mengetahui.jabatan, [Ketua Tim],
    v(1.7cm), v(1.7cm),
    underline(p.mengetahui.nama), underline(k.nama),
    [NIP/NIPH. #p.mengetahui.nip], [NIP/NIPH. #k.nip],
  )
  v(0.8em)
  align(center, block({
    set align(center)
    [Menyetujui, \ Kepala LPPM ITK]
    v(1.7cm)
    underline(p.kepala-lppm.nama)
    linebreak()
    [NIP. #p.kepala-lppm.nip]
  }))
})

// ---------------------------------------------------------
// Templat utama
// ---------------------------------------------------------

/// jenis: mis. "PROPOSAL PENELITIAN", "LAPORAN KEMAJUAN PENELITIAN",
/// "LAPORAN AKHIR PENGABDIAN KEPADA MASYARAKAT".
/// kegiatan: "penelitian" atau "pengabdian" (otomatis dari jenis).
#let dokumen-penelitian(jenis: "PROPOSAL PENELITIAN", kegiatan: auto, data: (:), pengesahan: none, body) = {
  let kegiatan = if kegiatan == auto {
    if jenis.contains("PENGABDIAN") { "pengabdian" } else { "penelitian" }
  } else { kegiatan }
  assert(kegiatan in ("penelitian", "pengabdian"), message: "kegiatan harus \"penelitian\" atau \"pengabdian\"")
  kegiatan-lppm.update(kegiatan)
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
  show heading.where(level: 2): it => block(above: 1.4em, below: 0.8em, sticky: true, {
    set text(size: 12pt, weight: "bold")
    if it.numbering != none { counter(heading).display(it.numbering) + h(0.6em) }
    it.body
  })
  show heading.where(level: 3): it => block(above: 1.2em, below: 0.7em, sticky: true, {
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

  sampul(jenis, data, kegiatan)
  if pengesahan != none { halaman-pengesahan(jenis, data, pengesahan, kegiatan) }
  counter(page).update(1)
  align(center, text(weight: "bold", jenis))
  body
}

// Nama lain yang lebih umum untuk template pengabdian.
#let dokumen-lppm = dokumen-penelitian
