// =========================================================
// LAPORAN AKHIR PENELITIAN: format LPPM Institut Teknologi Kalimantan
// Times New Roman (Liberation Serif) 12 pt, spasi 1,15, sitasi Vancouver.
//
// Cara pakai:
// 1. Isi data penelitian, halaman pengesahan, data kontrak, dan transaksi
//    anggaran di bawah.
// 2. Ganti isi contoh di setiap bab. Komentar "// Panduan" berisi ketentuan
//    LPPM; komentar tidak ikut tercetak.
// 3. Sitasi: tulis @kunci (misalnya @contoh2024jurnal) sesuai entri pustaka.bib.
// Seluruh isi di bawah adalah CONTOH (dummy).
// Cetak: dijilid langsung soft cover dengan sampul berwarna biru.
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
  nomor-surat-tugas: "000/ABC/2026",
  tahun: 2026,
)

// Data kontrak untuk SPTB.
#let kontrak = (
  nama: "Nama Ketua, S.Kom., M.Kom.",
  nip: "000000000000000000",
  alamat: "Alamat lengkap ketua tim",
  nomor-sk: "000/SK/2026",
  tanggal-sk: "2 Maret 2026",
  nomor-kontrak: "000/ABC/2026",
  tanggal-kontrak: "16 Maret 2026",
  nilai-kontrak: 15000000,
  terbilang: "lima belas juta rupiah",
)

#show: dokumen-penelitian.with(
  jenis: "LAPORAN AKHIR PENELITIAN",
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

// Panduan: ringkasan tidak lebih dari 500 kata: latar belakang, permasalahan,
// tujuan, metode dan teknik analisis, hasil, luaran, serta uraian TKT.
#bagian[Ringkasan]

Penelitian ini merancang sistem pemantauan kualitas udara berbasis _Internet of Things_ (IoT) untuk lingkungan kampus. Tiga unit prototipe diuji selama delapan minggu di dua lokasi. Setelah kalibrasi, galat rata-rata pengukuran PM2.5 turun dari 8% menjadi 4% terhadap alat ukur acuan. Dasbor daring telah digunakan pengelola kampus, dan artikel telah diterima pada jurnal nasional terakreditasi. Teknologi yang dihasilkan mencapai TKT 4.

*Kata kunci:* Internet of Things; kualitas udara; pemantauan; kampus berkelanjutan; sensor

// Panduan: data yang diperoleh, kemajuan pelaksanaan, dan analisis. Khusus
// Riset Terapan dan Pengembangan: rencana pengujian produk/feasibility study
// dan substansi produk (paten, hak cipta, dll.) beserta dokumentasi uji coba.
= Hasil Penelitian

== Pelaksanaan Penelitian

Seluruh tahap penelitian telah selesai (@capaian).

#figure(
  tabel-bernomor(
    kepala: ([Tahap], [Capaian], [Keterangan]),
    lebar: (1.6fr, 0.7fr, 1.7fr),
    ([Studi literatur dan analisis kebutuhan], [100%], [Selesai]),
    ([Perancangan perangkat], [100%], [Tiga unit prototipe terpasang]),
    ([Pengujian dan kalibrasi], [100%], [Dua lokasi, delapan minggu]),
    ([Analisis data dan penulisan artikel], [100%], [Artikel diterima]),
  ),
  caption: [Capaian setiap tahap penelitian],
) <capaian>

== Hasil Pengujian

Kalibrasi linear menurunkan galat rata-rata pengukuran PM2.5 (@galat), sejalan dengan temuan sebelumnya @contoh2023prosiding.

#figure(
  table(
    columns: (1fr, 1fr, 1fr),
    inset: 5pt,
    align: center,
    table.header(sel-kepala[Lokasi], sel-kepala[Galat sebelum kalibrasi], sel-kepala[Galat setelah kalibrasi]),
    [Gedung A], [7,6%], [3,8%],
    [Gedung B], [8,4%], [4,1%],
  ),
  caption: [Galat rata-rata pengukuran PM2.5 terhadap alat ukur acuan],
) <galat>

// Panduan: status luaran wajib dan tambahan, didukung bukti (tangkapan layar,
// nama jurnal/seminar, DOI) di lampiran.
= Status Luaran

#figure(
  tabel-bernomor(
    kepala: ([Luaran], [Target], [Status], [Keterangan]),
    lebar: (1.5fr, 0.8fr, 0.9fr, 1.3fr),
    ([Jurnal nasional terakreditasi], [Accepted], [Accepted], [Nama jurnal (SINTA 4)]),
    ([Artikel laman LPPM], [Published], [Published], [Katalog Riset]),
  ),
  caption: [Status luaran penelitian],
)

// Panduan: kesulitan atau hambatan selama penelitian dan pencapaian luaran.
= Kendala Pelaksanaan Penelitian

Pengiriman modul sensor terlambat tiga minggu sehingga jadwal pengujian bergeser.

// Panduan: rencana penyelesaian penelitian dan pencapaian luaran.
= Rencana Tahap Selanjutnya

+ Memperluas jaringan sensor ke seluruh gedung kampus (sesuai peta jalan 2027).
+ Mendaftarkan hak cipta perangkat lunak dasbor.

// Panduan: realisasi kerja sama dan kontribusi mitra (in-kind maupun in-cash).
// Hapus bab ini bila tidak ada mitra.
= Peran Mitra (Jika Ada)

Penelitian ini tidak melibatkan mitra.

// Panduan: gaya Vancouver; hanya pustaka yang disitasi yang dicantumkan.
#bagian[Daftar Pustaka]

#bibliography("pustaka.bib", style: "vancouver.csl", title: none)

// Panduan: lampiran berisi (1) Catatan harian (log book); (2) SPTB 100%;
// (3) Daftar nama mahasiswa terlibat; (4) Tabel rekap penggunaan anggaran;
// (5) Form usulan revisi perubahan anggaran; (6) Bukti luaran wajib;
// (7) Bukti luaran tambahan (jika ada).
#pagebreak()
#bagian[Lampiran]

#lampiran(halaman-baru: false)[(1) Lampiran Catatan Harian (Log Book)]

#log-book(
  ("02/04/2026", [Rapat koordinasi tim dan pembagian tugas], none),
  ("16/04/2026", [Perakitan prototipe pertama], [Foto perangkat]),
  ("07/05/2026", [Pemasangan perangkat di lokasi pertama], [Foto lokasi]),
  // Tambahkan baris sesuai kegiatan.
)

#lampiran[(2) Lampiran Surat Pernyataan Tanggung Jawab Belanja (SPTB) 100%]

#sptb(
  data,
  kontrak,
  persen: 100,
  tahap: (
    ([Pembayaran tahap 1: persiapan dan pelaksanaan penelitian], 10500000),
    ([Pembayaran tahap 2: pengujian, analisis data, dan luaran], 4500000),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
)

#lampiran[(3) Lampiran Daftar Nama Mahasiswa Terlibat]

#tabel-bernomor(
  kepala: ([Nama Mahasiswa], [NIM / Program Studi], [Judul Tugas Akhir (jika ada)]),
  lebar: (1.3fr, 1.3fr, 2fr),
  ([Nama Mahasiswa 1], [00000000 \ Informatika], [Judul tugas akhir]),
  ([Nama Mahasiswa 2], [00000000 \ Sistem Informasi], [--]),
)

_Keterangan: kegiatan penelitian melibatkan maksimal 5 mahasiswa._

// Setiap transaksi: ("Uraian", "Penerima", "tanggal", jumlah,
// (PPh 21, PPh 22, PPh 23, PPN)). Subtotal dan total dihitung otomatis.
#rekap-anggaran(
  judul: [(4) Lampiran Tabel Rekap Penggunaan Anggaran],
  (
    bahan: (
      ("Modul sensor PM2.5", "Toko Elektronik Contoh", "20/04/2026", 1350000, (0, 0, 0, 0)),
      ("Mikrokontroler dan catu daya", "Toko Elektronik Contoh", "20/04/2026", 1050000, (0, 0, 0, 0)),
    ),
    pengumpulan-data: (
      ("Transportasi pengambilan data", "Nama Ketua", "05/2026", 1000000, (0, 0, 0, 0)),
    ),
    analisis-data: (
      ("Langganan layanan cloud", "Penyedia Layanan Contoh", "04-09/2026", 1500000, (0, 0, 0, 0)),
    ),
    sewa-peralatan: (
      ("Sewa alat ukur acuan", "Laboratorium Contoh", "12/05/2026", 3000000, (0, 0, 0, 0)),
    ),
    luaran: (
      ("Biaya publikasi jurnal", "Pengelola Jurnal Contoh", "20/08/2026", 2500000, (0, 0, 0, 0)),
    ),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
  penanda-tangan: (
    (jabatan: [Pejabat Pembuat Komitmen], nama: "Nama PPK", nip: "000000000000000000"),
    (jabatan: [Bendahara Pengeluaran], nama: "Nama Bendahara", nip: "000000000000000000"),
    (jabatan: [Pemegang Uang Muka Kerja / Ketua Tim], nama: "Nama Ketua, S.Kom., M.Kom.", nip: "000000000000000000"),
  ),
)

#lampiran(halaman-baru: false)[(5) Lampiran Form Usulan Revisi Perubahan Anggaran Penelitian]

// Isi bila ada perubahan anggaran; hapus lampiran ini bila tidak ada.
#form-revisi-anggaran(
  data,
  kontrak,
  semula: (
    bahan: (("Bahan habis pakai", 1, "paket", 2400000),),
    pengumpulan-data: (("Pengumpulan data", 1, "paket", 1000000),),
    analisis-data: (("Analisis data", 1, "paket", 1500000),),
    sewa-peralatan: (("Sewa peralatan", 1, "paket", 3000000),),
    luaran: (("Biaya luaran", 1, "paket", 2500000),),
  ),
  menjadi: (
    bahan: (("Bahan habis pakai", 1, "paket", 2900000),),
    pengumpulan-data: (("Pengumpulan data", 1, "paket", 1000000),),
    analisis-data: (("Analisis data", 1, "paket", 1000000),),
    sewa-peralatan: (("Sewa peralatan", 1, "paket", 3000000),),
    luaran: (("Biaya luaran", 1, "paket", 2500000),),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
  mengetahui: (
    (jabatan: [Pejabat Pembuat Komitmen], nama: "Nama PPK", nip: "000000000000000000"),
    (jabatan: [Kepala LPPM ITK], nama: "Nama Kepala LPPM ITK", nip: "000000000000000000"),
  ),
)

#lampiran[(6) Lampiran Bukti Luaran Wajib]

Lampirkan bukti luaran wajib, misalnya surat penerimaan (_letter of acceptance_), tangkapan layar artikel, atau DOI.

#lampiran[(7) Lampiran Bukti Luaran Tambahan (Jika Ada)]

Lampirkan bukti luaran tambahan bila ada.
