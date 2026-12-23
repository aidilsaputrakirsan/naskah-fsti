// =========================================================
// LAPORAN KEMAJUAN PENELITIAN: format LPPM Institut Teknologi Kalimantan 2026
// Times New Roman (Liberation Serif) 12 pt, spasi 1,15, sitasi Vancouver.
//
// Cara pakai:
// 1. Isi data penelitian, halaman pengesahan, dan data kontrak di bawah.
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
  jenis: "LAPORAN KEMAJUAN PENELITIAN",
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
      ("Dana pribadi", 15000000),
      ("Sumber lain (sebutkan jika ada)", 0),
    ),
    tempat-tanggal: [Balikpapan, ... 2026],
    // Mengetahui: Kepala Pusat Riset ... atau Dekan; pilih salah satu sesuai
    // fokus riset penelitian (lihat panduan halaman pengesahan proposal).
    mengetahui: (jabatan: [Dekan Fakultas Sains dan Teknologi Informasi], nama: "Nama Dekan", nip: "000000000000000000"),
    kepala-lppm: (nama: "Nama Kepala LPPM ITK", nip: "000000000000000000"),
  ),
)

// Panduan: ringkasan tidak lebih dari 500 kata: latar belakang, permasalahan,
// tujuan, metode dan teknik analisis, hasil, luaran, serta uraian TKT.
#bagian[Ringkasan]

Penelitian ini merancang sistem pemantauan kualitas udara berbasis _Internet of Things_ (IoT) untuk lingkungan kampus. Hingga laporan ini disusun, prototipe perangkat telah selesai dirakit dan diuji selama empat minggu di dua lokasi. Hasil sementara menunjukkan galat rata-rata pengukuran PM2.5 sebesar 8% terhadap alat ukur acuan. Artikel untuk jurnal nasional terakreditasi sedang disusun.

*Kata kunci:* Internet of Things; kualitas udara; pemantauan; kampus berkelanjutan; sensor

// Panduan: data yang diperoleh, kemajuan pelaksanaan, dan analisis, disajikan
// dengan gambar/tabel/grafik serta didukung pustaka primer terkini. Khusus
// Riset Terapan dan Pengembangan: rencana pengujian produk/feasibility study
// dan substansi produk (paten, hak cipta, dll.) beserta dokumentasi uji coba.
= Hasil Penelitian

== Kemajuan Pelaksanaan

Tahap perancangan perangkat keras dan perangkat lunak telah selesai 100%. Tahap pengujian akurasi berjalan 60% (@capaian).

#figure(
  tabel-bernomor(
    kepala: ([Tahap], [Capaian], [Keterangan]),
    lebar: (1.6fr, 0.7fr, 1.7fr),
    ([Studi literatur dan analisis kebutuhan], [100%], [Selesai]),
    ([Perancangan perangkat], [100%], [Tiga unit prototipe terpasang]),
    ([Pengujian dan kalibrasi], [60%], [Pengujian di lokasi kedua berlangsung]),
  ),
  caption: [Capaian setiap tahap penelitian],
) <capaian>

== Hasil Sementara

Pengukuran PM2.5 menunjukkan pola yang konsisten dengan alat ukur acuan, sejalan dengan temuan sebelumnya @contoh2023prosiding.

// Panduan: status luaran wajib dan tambahan, didukung bukti kemajuan (tangkapan
// layar, nama jurnal/seminar, DOI) di lampiran. Unggah bukti melalui
// simpas.itk.ac.id.
= Status Luaran

#figure(
  tabel-bernomor(
    kepala: ([Luaran], [Target], [Status], [Keterangan]),
    lebar: (1.5fr, 0.8fr, 0.9fr, 1.3fr),
    ([Jurnal nasional terakreditasi], [Accepted], [Draf], [Nama jurnal (SINTA 4)]),
    ([Artikel laman LPPM], [Published], [Belum], [Katalog Riset]),
  ),
  caption: [Status luaran penelitian],
)

// Panduan: kesulitan atau hambatan, termasuk penjelasan bila pelaksanaan atau
// luaran tidak sesuai rencana.
= Kendala Pelaksanaan Penelitian

Pengiriman modul sensor terlambat tiga minggu sehingga jadwal pengujian bergeser.

// Panduan: rencana penyelesaian penelitian dan pencapaian luaran.
= Rencana Tahap Selanjutnya

+ Menyelesaikan pengujian di lokasi kedua.
+ Menganalisis data dan menyusun artikel jurnal.

// Panduan: realisasi kerja sama dan kontribusi mitra (in-kind maupun in-cash).
// Hapus bab ini bila tidak ada mitra.
= Peran Mitra (Jika Ada)

Penelitian ini tidak melibatkan mitra.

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
  ("02/04/2026", [Rapat koordinasi tim dan pembagian tugas], none),
  ("16/04/2026", [Perakitan prototipe pertama], [Foto perangkat]),
  ("07/05/2026", [Pemasangan perangkat di lokasi pertama], [Foto lokasi]),
  // Tambahkan baris sesuai kegiatan.
)

#lampiran[(2) Lampiran Surat Pernyataan Tanggung Jawab Belanja (SPTB) 70%]

// Rincian per komponen: ("Uraian", jumlah). Total komponen dan jumlah
// keseluruhan dihitung otomatis; jumlah tidak boleh melebihi nilai kontrak.
#sptb(
  data,
  kontrak,
  persen: 70,
  rincian: (
    bahan: (("Modul sensor PM2.5 dan mikrokontroler", 2400000), ("Casing dan komponen pendukung", 600000)),
    pengumpulan-data: (("Transportasi pengambilan data", 700000),),
    analisis-data: (("Langganan layanan cloud", 1000000),),
    sewa-peralatan: (("Sewa alat ukur kualitas udara acuan", 2500000),),
    luaran: (("Penyuntingan bahasa artikel", 500000),),
    honorarium: (("Honorarium ketua dan anggota peneliti", 2800000),),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
)

#lampiran[(3) Lampiran Daftar Nama Mahasiswa Terlibat]

#daftar-mahasiswa(
  ([Nama Mahasiswa 1], [00000000 / Informatika], [Judul tugas akhir]),
  ([Nama Mahasiswa 2], [00000000 / Sistem Informasi], [--]),
)

#lampiran[(4) Lampiran Bukti Luaran Wajib]

// Tempel tangkapan layar bukti luaran (status submit/accepted, nama jurnal,
// DOI), misalnya #image("bukti-jurnal.png", width: 80%).
#kotak-gambar[Tangkapan layar bukti submit artikel ke jurnal nasional terakreditasi]

#lampiran[(5) Lampiran Bukti Luaran Tambahan (Jika Ada)]

#kotak-gambar[Bukti luaran tambahan (hapus lampiran ini bila tidak ada)]
