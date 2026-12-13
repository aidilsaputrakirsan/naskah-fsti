// =========================================================
// PROPOSAL PENELITIAN: format LPPM Institut Teknologi Kalimantan
// Times New Roman (Liberation Serif) 12 pt, spasi 1,15, sitasi Vancouver.
//
// Cara pakai:
// 1. Isi data penelitian dan halaman pengesahan di bawah.
// 2. Ganti isi contoh di setiap bab. Komentar "// Panduan" berisi ketentuan
//    LPPM; komentar tidak ikut tercetak.
// 3. Sitasi: tulis @kunci (misalnya @contoh2024jurnal) sesuai entri pustaka.bib.
// Seluruh isi di bawah adalah CONTOH (dummy).
// =========================================================

#import "lppm-itk.typ": *

#let data = (
  judul: "Pengembangan Sistem Pemantauan Kualitas Udara Berbasis Internet of Things di Lingkungan Kampus",
  // Skema: Riset Dosen Pemula, Riset Kolaborasi Dalam Negeri, Riset Kolaborasi
  // Luar Negeri, Riset Kebijakan Strategis, Riset Pendukung IKN, Riset Tenaga
  // Kependidikan, Riset Konektivitas Nusantara, Riset Pascasarjana, Riset
  // Inovasi, Riset Stimulus Startup, Riset Pengembangan PUI, Penelitian
  // Unggulan Fokus Riset, Riset Hilirisasi.
  skema: "Riset Dosen Pemula",
  tema: "Teknologi Informasi dan Komunikasi",
  topik: "Internet of Things untuk Kampus Berkelanjutan",
  // Nomor SDGs yang relevan, maksimal 3.
  sdgs: (3, 9, 11),
  // Orang pertama adalah ketua.
  tim: (
    (nama: "Nama Ketua, S.Kom., M.Kom.", prodi: "Informatika"),
    (nama: "Nama Anggota 1, S.T., M.T.", prodi: "Sistem Informasi"),
    (nama: "Nama Anggota 2, S.Si., M.Si.", prodi: "Matematika"),
  ),
  tahun: 2026,
)

#show: dokumen-penelitian.with(
  jenis: "PROPOSAL PENELITIAN",
  data: data,
  pengesahan: (
    ketua: (
      nama: "Nama Ketua, S.Kom., M.Kom.",
      nip: "000000000000000000",
      pangkat: "Penata Muda Tk. I / III-b",
      jabatan: "Asisten Ahli",
      prodi: "Informatika",
      jurusan: "Nama Jurusan",
      fakultas: "Fakultas Sains dan Teknologi Informasi",
      kontak: "0812-0000-0000 / nama.ketua@lecturer.itk.ac.id",
    ),
    jumlah-mahasiswa: 2,
    // Isi bila ada mitra; jika tidak, tulis: mitra: none,
    mitra: none,
    biaya: (
      ("Dana ITK", 15000000),
      ("Sumber lain (sebutkan jika ada)", 0),
    ),
    tempat-tanggal: [Balikpapan, ... 2026],
    mengetahui: (jabatan: [Dekan Fakultas Sains dan Teknologi Informasi], nama: "Nama Dekan", nip: "000000000000000000"),
    kepala-lppm: (nama: "Nama Kepala LPPM ITK", nip: "000000000000000000"),
  ),
)

// Panduan: ringkasan tidak lebih dari 500 kata: latar belakang (isu dan
// fenomena), rangkuman permasalahan, tujuan, metode dan teknik analisis, hasil
// yang direncanakan, luaran yang ditargetkan, serta uraian TKT yang diusulkan.
#bagian[Ringkasan]

Kualitas udara di lingkungan kampus memengaruhi kesehatan dan kenyamanan sivitas akademika, tetapi pemantauannya masih dilakukan secara manual dan tidak berkala. Penelitian ini bertujuan merancang sistem pemantauan kualitas udara berbasis _Internet of Things_ (IoT) yang mengukur konsentrasi PM2.5, CO#sub[2], suhu, dan kelembapan secara waktu nyata. Metode yang digunakan adalah _prototyping_ dengan pengujian akurasi sensor terhadap alat ukur acuan. Luaran yang ditargetkan adalah artikel pada jurnal nasional terakreditasi dan artikel laman LPPM. Penelitian ini dimulai pada TKT 2 dan ditargetkan mencapai TKT 4.

*Kata kunci:* Internet of Things; kualitas udara; pemantauan; kampus berkelanjutan; sensor

// Panduan: tidak lebih dari 500 kata: (1) latar belakang isu dan fenomena,
// (2) permasalahan utama, (3) tujuan khusus, (4) urgensi penelitian, serta
// spesifikasi khusus terkait skema.
= Pendahuluan

== Latar Belakang

Paparan polutan udara dalam jangka panjang berkaitan dengan gangguan pernapasan @contoh2024jurnal. Kampus dengan aktivitas konstruksi dan lalu lintas kendaraan memerlukan data kualitas udara yang berkelanjutan sebagai dasar pengambilan keputusan @contoh2025web.

== Rumusan Masalah

+ Bagaimana merancang perangkat pemantau kualitas udara yang murah dan andal?
+ Seberapa akurat hasil pengukuran sensor dibandingkan alat ukur acuan?

== Tujuan Khusus

Menghasilkan prototipe sistem pemantauan kualitas udara beserta dasbor daring yang dapat diakses sivitas akademika.

== Urgensi Penelitian

Data waktu nyata memungkinkan pengelola kampus menjadwalkan aktivitas luar ruang dan mengevaluasi kebijakan kampus hijau.

// Panduan: tidak lebih dari 1000 kata: teori pendukung, state of the art, dan
// peta jalan (road map) penelitian (gambar). Utamakan jurnal/paten 10 tahun
// terakhir.
= Tinjauan Pustaka

== State of the Art

Penelitian sebelumnya memanfaatkan sensor optik berbiaya rendah untuk mengukur partikulat @contoh2023prosiding. Kalibrasi lapangan diperlukan agar hasilnya mendekati alat acuan @contoh2022buku.

== Peta Jalan Penelitian

#figure(
  {
    set text(size: 10pt)
    let tahap(tahun, isi, warna) = box(width: 100%, inset: 8pt, radius: 4pt, fill: warna, stroke: 0.5pt)[
      #strong(tahun) \ #isi
    ]
    grid(
      columns: (1fr, auto, 1fr, auto, 1fr),
      align: horizon,
      column-gutter: 4pt,
      tahap([2025], [Studi awal dan pemilihan sensor], rgb("#E3EEF9")),
      sym.arrow.r,
      tahap([2026 (usulan ini)], [Prototipe dan pengujian akurasi], rgb("#FFE9B8")),
      sym.arrow.r,
      tahap([2027], [Jaringan sensor seluruh kampus], rgb("#E3EEF9")),
    )
  },
  caption: [Peta jalan penelitian],
)

// Panduan: tidak lebih dari 1000 kata: cara, tahap, dan teknik untuk mencapai
// tujuan dan luaran, diagram alir penelitian, indikator capaian, serta tugas
// masing-masing anggota.
= Metode

Penelitian dilaksanakan dalam empat tahap seperti pada @alir.

#figure(
  {
    set text(size: 10pt)
    let kotak(isi) = box(width: 9cm, inset: 7pt, radius: 4pt, stroke: 0.6pt, fill: rgb("#F3F6FA"), align(center, isi))
    stack(
      spacing: 4pt,
      kotak[Studi literatur dan analisis kebutuhan],
      sym.arrow.b,
      kotak[Perancangan perangkat keras dan perangkat lunak],
      sym.arrow.b,
      kotak[Pengujian akurasi terhadap alat ukur acuan],
      sym.arrow.b,
      kotak[Penyusunan laporan dan artikel ilmiah],
    )
  },
  caption: [Diagram alir penelitian],
) <alir>

#figure(
  tabel-bernomor(
    kepala: ([Nama], [Peran], [Tugas]),
    lebar: (1.3fr, 0.8fr, 2fr),
    ([Nama Ketua], [Ketua], [Koordinasi, perancangan sistem, penulisan artikel]),
    ([Nama Anggota 1], [Anggota], [Pengembangan dasbor dan basis data]),
    ([Nama Anggota 2], [Anggota], [Analisis statistik hasil pengujian]),
  ),
  caption: [Pembagian tugas tim peneliti],
)

// Panduan: capaian luaran wajib dan tambahan sesuai skema, lengkap dengan
// target capaian dan tujuan publikasi.
= Luaran Penelitian

#figure(
  tabel-bernomor(
    kepala: ([Luaran], [Target Capaian], [Keterangan Luaran]),
    lebar: (1.6fr, 1fr, 1.4fr),
    ([Jurnal nasional terakreditasi], [Accepted], [Nama jurnal (terakreditasi SINTA 4)]),
    ([Prosiding internasional terindeks], [Accepted], [Nama seminar internasional]),
    ([Artikel laman LPPM], [Published], [Katalog Riset]),
  ),
  caption: [Rencana luaran penelitian],
)

// Panduan: isi langsung tabel jadwal; baris boleh ditambah.
#bagian[Jadwal]

#jadwal(
  ([Studi literatur dan analisis kebutuhan], (1, 2)),
  ([Perancangan perangkat], (2, 3, 4)),
  ([Pengujian dan kalibrasi], (5, 6, 7)),
  ([Analisis data], (7, 8)),
  ([Penulisan artikel dan laporan], (8, 9, 10)),
)

// Panduan: gaya Vancouver; hanya pustaka yang disitasi yang dicantumkan.
#bagian[Daftar Pustaka]

#bibliography("pustaka.bib", style: "vancouver.csl", title: none)

// Panduan: (1) Justifikasi Anggaran; (2) Susunan Organisasi Tim Pengusul dan
// Pembagian Tugas; (3) Biodata Ketua dan Anggota; (4) Surat Pernyataan Ketua
// Tim Pengusul; (5) Surat Pernyataan Kesediaan Mitra (jika ada); (6) Daftar
// Nama Mahasiswa Terlibat; (7) Surat Keterangan Dosen Pembimbing dan (8) Surat
// Keterangan Aktif Mahasiswa (khusus riset Pascasarjana).
#pagebreak()
#bagian[Lampiran]

#lampiran(halaman-baru: false)[(1) Lampiran Justifikasi Anggaran Penelitian]

// Setiap baris: ("Uraian", banyak, "satuan", harga satuan). Jumlah, subtotal,
// total, dan batas 30% biaya luaran dihitung otomatis.
#justifikasi-anggaran((
  bahan: (
    ("Modul sensor PM2.5", 3, "unit", 450000),
    ("Mikrokontroler dan catu daya", 3, "paket", 350000),
  ),
  pengumpulan-data: (
    ("Transportasi pengambilan data", 10, "kali", 100000),
  ),
  analisis-data: (
    ("Langganan layanan cloud", 6, "bulan", 250000),
  ),
  sewa-peralatan: (
    ("Sewa alat ukur kualitas udara acuan", 2, "hari", 1500000),
  ),
  luaran: (
    ("Biaya publikasi jurnal nasional", 1, "artikel", 2500000),
  ),
))

#lampiran[(2) Susunan Organisasi Tim Pengusul dan Pembagian Tugas]

#tabel-bernomor(
  kepala: ([Nama / NIP], [Prodi], [Bidang Ilmu], [Alokasi Waktu (jam/ minggu)], [Uraian Tugas]),
  lebar: (4.3cm, 1fr, 1fr, 2cm, 1.4fr),
  ([Nama Ketua \ 000000000000000000], [Informatika], [Sistem Tertanam], [10], [Koordinasi dan perancangan sistem]),
  ([Nama Anggota 1 \ 000000000000000000], [Sistem Informasi], [Rekayasa Perangkat Lunak], [8], [Pengembangan dasbor]),
)

#lampiran[(3) Biodata Ketua dan Anggota]

Tuliskan biodata ketua dan setiap anggota (identitas diri, riwayat pendidikan, dan publikasi lima tahun terakhir).

#lampiran[(4) Surat Pernyataan Ketua Tim Pengusul]

Lampirkan surat pernyataan orisinalitas yang telah ditandatangani.

#lampiran[(6) Daftar Nama Mahasiswa Terlibat]

#tabel-bernomor(
  kepala: ([Nama Mahasiswa], [NIM / Program Studi], [Judul Tugas Akhir (jika ada)]),
  lebar: (1.3fr, 1.3fr, 2fr),
  ([Nama Mahasiswa 1], [00000000 \ Informatika], [Judul tugas akhir]),
  ([Nama Mahasiswa 2], [00000000 \ Sistem Informasi], [--]),
)

_Keterangan: kegiatan penelitian melibatkan maksimal 5 mahasiswa._
