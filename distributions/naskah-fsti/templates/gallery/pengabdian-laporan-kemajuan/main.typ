// =========================================================
// LAPORAN KEMAJUAN PENGABDIAN KEPADA MASYARAKAT: format LPPM ITK 2026
// Times New Roman (Liberation Serif) 12 pt, spasi 1,15, sitasi Vancouver.
// Cetak: dijilid langsung soft cover dengan sampul berwarna hijau.
//
// Cara pakai:
// 1. Isi data kegiatan, halaman pengesahan, dan data kontrak di bawah.
// 2. Ganti isi contoh di setiap bab. Komentar "// Panduan" berisi ketentuan
//    LPPM; komentar tidak ikut tercetak.
// 3. Sitasi: tulis @kunci (misalnya @contoh2024jurnal) sesuai entri pustaka.bib.
// Seluruh isi di bawah adalah CONTOH (dummy).
// =========================================================

#import "lppm-itk.typ": *

#let data = (
  judul: "Penerapan Pencatatan Penjualan Digital dan Pemasaran Daring bagi UMKM Olahan Ikan di Kelurahan Contoh, Balikpapan",
  // Skema: PPK, PPD, PMMD, PAR.
  skema: "PPK",
  // SDGs yang relevan; minimal mencakup salah satu SDG 1, 4, atau 17.
  sdgs: (1, 8, 17),
  // Orang pertama adalah ketua.
  tim: (
    (nama: "Nama Ketua, S.Kom., M.Kom.", prodi: "Sistem Informasi"),
    (nama: "Nama Anggota 1, S.E., M.M.", prodi: "Bisnis Digital"),
    (nama: "Nama Anggota 2, S.T., M.T.", prodi: "Informatika"),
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
  nilai-kontrak: 20000000,
  terbilang: "dua puluh juta rupiah",
)

#show: dokumen-lppm.with(
  jenis: "LAPORAN KEMAJUAN PENGABDIAN KEPADA MASYARAKAT",
  data: data,
  pengesahan: (
    ketua: (
      nama: "Nama Ketua, S.Kom., M.Kom.",
      nip: "000000000000000000",
      pangkat: "Penata Muda Tk. I / III-b",
      jabatan: "Asisten Ahli",
      prodi: "Sistem Informasi",
      jurusan: "Nama Jurusan",
      fakultas: "Fakultas Sains dan Teknologi Informasi",
      kontak: "0812-0000-0000 / nama.ketua@lecturer.itk.ac.id",
    ),
    jumlah-mahasiswa: 8,
    mitra: (
      nama: "Kelompok UMKM Olahan Ikan Contoh",
      kontak: "0812-0000-0002 / umkm.contoh@example.org",
      jabatan: "Ketua Kelompok",
      alamat: "Kelurahan Contoh, Kota Balikpapan",
    ),
    biaya: (
      ("Dana pribadi", 20000000),
      ("Sumber lain (sebutkan jika ada)", 0),
    ),
    tempat-tanggal: [Balikpapan, ... 2026],
    mengetahui: (jabatan: [Dekan Fakultas Sains dan Teknologi Informasi], nama: "Nama Dekan", nip: "000000000000000000"),
    kepala-lppm: (nama: "Nama Kepala LPPM ITK", nip: "000000000000000000"),
  ),
)

// Panduan: maksimal 500 kata: latar belakang, tujuan, dan hasil kegiatan,
// serta ketercapaian luaran. Kata kunci maksimal 5 kata.
#bagian[Ringkasan]

Kegiatan ini membantu kelompok UMKM olahan ikan di Kelurahan Contoh mencatat penjualan secara digital dan memasarkan produk secara daring. Hingga laporan ini disusun, sosialisasi dan pelatihan telah dilaksanakan, tiga tablet kasir telah terpasang, dan delapan anggota mulai mencatat penjualan harian dengan aplikasi. Artikel untuk jurnal pengabdian sedang disusun dan video kegiatan dalam tahap penyuntingan.

*Kata kunci:* UMKM; olahan ikan; pencatatan digital; pemasaran daring; pemberdayaan

// Panduan: 1000-2000 kata: progres atau hasil kegiatan yang didukung data dan
// analisis. Indikator dapat didasarkan pada kuesioner yang diisi masyarakat;
// kondisi mitra sebelum dan sesudah kegiatan berasal dari tabulasi kuesioner.
= Hasil Pengabdian kepada Masyarakat

== Kemajuan Pelaksanaan

#figure(
  tabel-bernomor(
    kepala: ([Tahap], [Capaian], [Keterangan]),
    lebar: (1.6fr, 0.7fr, 1.7fr),
    ([Sosialisasi program], [100%], [Dihadiri 12 anggota kelompok]),
    ([Pelatihan pembukuan dan pemasaran daring], [100%], [Dua sesi pelatihan]),
    ([Penerapan teknologi], [80%], [Tiga tablet kasir terpasang]),
    ([Pendampingan dan evaluasi], [40%], [Pendampingan mingguan berjalan]),
  ),
  caption: [Capaian setiap tahap kegiatan],
)

== Kondisi Mitra Sebelum dan Sesudah Kegiatan

Perubahan kondisi mitra diukur dengan kuesioner sebelum dan sesudah kegiatan, mengikuti praktik evaluasi pemberdayaan UMKM digital @contoh2024jurnal.

#figure(
  tabel-bernomor(
    kepala: ([Indikator], [Sebelum], [Sesudah]),
    lebar: (2fr, 1fr, 1fr),
    ([Anggota yang mencatat penjualan secara digital], [0 orang], [8 orang]),
    ([Akun lokapasar aktif], [0 akun], [2 akun]),
    ([Rata-rata skor pemahaman pemasaran daring (1--4)], [1,6], [3,1]),
  ),
  caption: [Kondisi mitra berdasarkan tabulasi kuesioner],
)

// Panduan: status luaran wajib dan tambahan, didukung bukti (tangkapan layar,
// nama jurnal/seminar, DOI) di lampiran.
= Status Luaran

#figure(
  tabel-bernomor(
    kepala: ([Luaran], [Target], [Status], [Keterangan]),
    lebar: (1.4fr, 1fr, 0.9fr, 1.4fr),
    ([Jurnal nasional], [Published], [Draf], [PIKAT (Jurnal Pengabdian LPPM ITK)]),
    ([Artikel di laman ITK], [Published], [Terbit], [Website Prodi Sistem Informasi]),
    ([Video aftermovie], [Published], [Penyuntingan], [YouTube]),
  ),
  caption: [Status luaran kegiatan],
)

// Panduan: kesulitan atau hambatan selama kegiatan dan dalam mencapai luaran.
= Kendala Pelaksanaan Pengabdian kepada Masyarakat

Sinyal internet di lokasi mitra tidak stabil sehingga sinkronisasi aplikasi kasir sering tertunda.

// Panduan: rencana penyelesaian kegiatan dan pencapaian luaran.
= Rencana Tahap Selanjutnya

+ Memasang penguat sinyal dan mengaktifkan mode luring pada aplikasi.
+ Menyelesaikan pendampingan dan evaluasi akhir dengan kuesioner.
+ Menyelesaikan artikel jurnal, modul ber-ISBN, dan video kegiatan.

// Panduan: keterlibatan mitra dalam kegiatan (wajib ada).
= Peran Mitra

Mitra menyediakan balai pertemuan untuk pelatihan, menghadirkan anggota, dan menunjuk dua kader digital yang membantu anggota lain.

// Panduan: gaya Vancouver; hanya pustaka yang disitasi yang dicantumkan.
#bagian[Daftar Pustaka]

#bibliography("pustaka.bib", style: "vancouver.csl", title: none)

// Panduan: lampiran berisi (1) Catatan harian (log book); (2) SPTB 70%;
// (3) Daftar nama mahasiswa terlibat; (4) Bukti luaran wajib; (5) Bukti
// luaran tambahan (jika ada).
#pagebreak()
#bagian[Lampiran]

#lampiran(halaman-baru: false)[(1) Lampiran Catatan Harian (Log Book)]

#log-book(
  ("06/04/2026", [Koordinasi awal dengan ketua kelompok mitra], none),
  ("20/04/2026", [Sosialisasi program kepada anggota], [Foto kegiatan]),
  ("11/05/2026", [Pelatihan pembukuan digital], [Foto dan daftar hadir]),
  ("25/05/2026", [Instalasi tablet kasir], [Foto perangkat]),
  // Tambahkan baris sesuai kegiatan.
)

#lampiran[(2) Lampiran Surat Pernyataan Tanggung Jawab Belanja (SPTB) 70% Pengabdian kepada Masyarakat]

// Rincian per komponen: ("Uraian", jumlah). Total komponen dan jumlah
// keseluruhan dihitung otomatis; jumlah tidak boleh melebihi nilai kontrak.
#sptb(
  data,
  kontrak,
  persen: 70,
  rincian: (
    upah-jasa: (("Tenaga pendamping lapangan", 800000),),
    teknologi-inovasi: (("Tablet kasir", 7500000), ("Printer struk termal", 1800000)),
    pelatihan: (("Konsumsi peserta pelatihan", 1800000), ("Modul pelatihan cetak", 900000)),
    perjalanan: (("Transportasi tim ke lokasi mitra", 800000),),
    luaran: (("Produksi video kegiatan (uang muka)", 400000),),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
)

#lampiran[(3) Lampiran Daftar Nama Mahasiswa Terlibat]

#daftar-mahasiswa(
  ([Nama Mahasiswa 1], [00000000 / Sistem Informasi]),
  ([Nama Mahasiswa 2], [00000000 / Sistem Informasi]),
  ([Nama Mahasiswa 3], [00000000 / Bisnis Digital]),
  ([Nama Mahasiswa 4], [00000000 / Bisnis Digital]),
  ([Nama Mahasiswa 5], [00000000 / Informatika]),
  ([Nama Mahasiswa 6], [00000000 / Informatika]),
  ([Nama Mahasiswa 7], [00000000 / Matematika]),
  ([Nama Mahasiswa 8], [00000000 / Statistika]),
)

#lampiran[(4) Lampiran Bukti Luaran Wajib]

// Tempel bukti, misalnya #image("bukti-jurnal.png", width: 80%).
#kotak-gambar[Tangkapan layar bukti submit artikel ke jurnal pengabdian]

#lampiran[(5) Lampiran Bukti Luaran Tambahan (Jika Ada)]

#kotak-gambar[Bukti luaran tambahan (hapus lampiran ini bila tidak ada)]
