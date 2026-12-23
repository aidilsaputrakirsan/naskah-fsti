// =========================================================
// LAPORAN AKHIR PENGABDIAN KEPADA MASYARAKAT: format LPPM ITK 2026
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
  jenis: "LAPORAN AKHIR PENGABDIAN KEPADA MASYARAKAT",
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

Kegiatan ini membantu kelompok UMKM olahan ikan di Kelurahan Contoh mencatat penjualan secara digital dan memasarkan produk secara daring. Seluruh tahap telah dilaksanakan: sosialisasi, pelatihan, penerapan tiga tablet kasir, pendampingan selama empat bulan, dan evaluasi dengan kuesioner. Dua belas anggota kini mencatat penjualan secara digital dan tiga akun lokapasar aktif. Luaran yang tercapai adalah artikel pada jurnal pengabdian, modul ber-ISBN, artikel di laman ITK, dan video kegiatan.

*Kata kunci:* UMKM; olahan ikan; pencatatan digital; pemasaran daring; pemberdayaan

// Panduan: 1000-2000 kata: hasil kegiatan akhir yang didukung data dan
// analisis. Indikator dapat didasarkan pada kuesioner yang diisi masyarakat;
// kondisi mitra sebelum dan sesudah kegiatan berasal dari tabulasi kuesioner.
= Hasil Pengabdian kepada Masyarakat

== Pelaksanaan Kegiatan

#figure(
  tabel-bernomor(
    kepala: ([Tahap], [Capaian], [Keterangan]),
    lebar: (1.6fr, 0.7fr, 1.7fr),
    ([Sosialisasi program], [100%], [Dihadiri 12 anggota kelompok]),
    ([Pelatihan pembukuan dan pemasaran daring], [100%], [Dua sesi pelatihan]),
    ([Penerapan teknologi], [100%], [Tiga tablet kasir dan penguat sinyal terpasang]),
    ([Pendampingan dan evaluasi], [100%], [Pendampingan mingguan selama empat bulan]),
    ([Keberlanjutan], [100%], [Dua kader digital ditetapkan]),
  ),
  caption: [Capaian setiap tahap kegiatan],
)

== Kondisi Mitra Sebelum dan Sesudah Kegiatan

Perubahan kondisi mitra diukur dengan kuesioner sebelum dan sesudah kegiatan, mengikuti praktik evaluasi pemberdayaan UMKM digital @contoh2024jurnal.

#figure(
  tabel-bernomor(
    kepala: ([Indikator], [Sebelum], [Sesudah]),
    lebar: (2fr, 1fr, 1fr),
    ([Anggota yang mencatat penjualan secara digital], [0 orang], [12 orang]),
    ([Akun lokapasar aktif], [0 akun], [3 akun]),
    ([Produk dengan label kemasan lengkap], [0 produk], [3 produk]),
    ([Rata-rata skor pemahaman pemasaran daring (1--4)], [1,6], [3,4]),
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
    ([Jurnal nasional], [Published], [Published], [PIKAT (Jurnal Pengabdian LPPM ITK)]),
    ([Modul ajar ber-ISBN], [Ber-ISBN], [Ber-ISBN], [Modul pembukuan digital UMKM]),
    ([Artikel di laman ITK], [Published], [Published], [Website Prodi Sistem Informasi]),
    ([Video aftermovie], [Published], [Published], [YouTube]),
  ),
  caption: [Status luaran kegiatan],
)

// Panduan: kesulitan atau hambatan selama kegiatan dan dalam mencapai luaran.
= Kendala Pelaksanaan Pengabdian kepada Masyarakat

Sinyal internet di lokasi mitra tidak stabil sehingga tim menambahkan penguat sinyal dan mengaktifkan mode luring pada aplikasi kasir.

// Panduan: rencana tindak lanjut setelah kegiatan selesai.
= Rencana Tahap Selanjutnya

Kader digital melanjutkan pendampingan anggota. Tim mengusulkan kegiatan lanjutan untuk sertifikasi halal dan izin edar produk.

// Panduan: keterlibatan mitra dalam kegiatan (wajib ada).
= Peran Mitra

Mitra menyediakan balai pertemuan, menghadirkan anggota, menunjuk dua kader digital, dan mengisi kuesioner evaluasi.

// Panduan: gaya Vancouver; hanya pustaka yang disitasi yang dicantumkan.
#bagian[Daftar Pustaka]

#bibliography("pustaka.bib", style: "vancouver.csl", title: none)

// Panduan: lampiran berisi (1) Catatan harian (log book); (2) SPTB 100%;
// (3) Tabel rekap anggaran; (4) Surat Perintah Bayar; (5) Kuitansi ITK;
// (6) Nota/kuitansi/bukti bayar asli; (7) Berita Acara Serah Terima;
// (8) Form Identifikasi TTG (jika ada TTG); (9) Daftar nama mahasiswa
// terlibat; (10) Kuesioner kegiatan; (11) Form usulan revisi perubahan
// anggaran; (12) Bukti luaran wajib; (13) Bukti luaran tambahan (jika ada).
// Skema PAR tidak perlu melampirkan (2), (3), (4), dan (11).
#pagebreak()
#bagian[Lampiran]

#lampiran(halaman-baru: false)[(1) Lampiran Catatan Harian (Log Book)]

#log-book(
  ("06/04/2026", [Koordinasi awal dengan ketua kelompok mitra], none),
  ("20/04/2026", [Sosialisasi program kepada anggota], [Foto kegiatan]),
  ("11/05/2026", [Pelatihan pembukuan digital], [Foto dan daftar hadir]),
  ("25/05/2026", [Instalasi tablet kasir], [Foto perangkat]),
  ("15/06/2026", [Pelatihan pemasaran daring], [Foto dan daftar hadir]),
  ("14/09/2026", [Evaluasi akhir dan pengisian kuesioner], [Rekap kuesioner]),
  // Tambahkan baris sesuai kegiatan.
)

#lampiran[(2) Lampiran Surat Pernyataan Tanggung Jawab Belanja (SPTB) 100% Pengabdian kepada Masyarakat]

// Rincian per komponen: ("Uraian", jumlah). Total komponen dan jumlah
// keseluruhan dihitung otomatis; jumlah tidak boleh melebihi nilai kontrak.
#sptb(
  data,
  kontrak,
  persen: 100,
  rincian: (
    upah-jasa: (("Tenaga pendamping lapangan", 1200000), ("Teknisi instalasi perangkat", 400000)),
    teknologi-inovasi: (
      ("Tablet kasir", 7500000),
      ("Printer struk termal", 1800000),
      ("Langganan aplikasi kasir daring", 1200000),
      ("Kemasan berlabel dan kode QR", 1500000),
      ("Penguat sinyal (router 4G)", 600000),
    ),
    pelatihan: (("Konsumsi peserta pelatihan", 1800000), ("Modul pelatihan cetak", 900000)),
    perjalanan: (("Transportasi tim ke lokasi mitra", 1200000),),
    luaran: (("Publikasi jurnal pengabdian", 500000), ("Pengurusan ISBN modul", 600000), ("Produksi video kegiatan", 800000)),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
)

// Setiap transaksi: ("Uraian", "Penerima", "tanggal", jumlah,
// (PPh 21, PPh 22, PPh 23, PPN)). Subtotal dan total dihitung otomatis.
#rekap-anggaran(
  judul: [(3) Lampiran Tabel Rekap Penggunaan Anggaran Pengabdian kepada Masyarakat],
  (
    upah-jasa: (
      ("Tenaga pendamping lapangan", "Nama Pendamping", "30/08/2026", 1200000, (60000, 0, 0, 0)),
      ("Teknisi instalasi perangkat", "Nama Teknisi", "25/05/2026", 400000, (20000, 0, 0, 0)),
    ),
    teknologi-inovasi: (
      ("Tablet kasir (3 unit)", "Toko Elektronik Contoh", "18/05/2026", 7500000, (0, 112500, 0, 0)),
      ("Printer struk termal (3 unit)", "Toko Elektronik Contoh", "18/05/2026", 1800000, (0, 0, 0, 0)),
      ("Langganan aplikasi kasir daring", "Penyedia Aplikasi Contoh", "05-12/2026", 1200000, (0, 0, 0, 0)),
      ("Kemasan berlabel dan kode QR", "Percetakan Contoh", "08/06/2026", 1500000, (0, 0, 0, 0)),
      ("Penguat sinyal (router 4G)", "Toko Elektronik Contoh", "22/06/2026", 600000, (0, 0, 0, 0)),
    ),
    pelatihan: (
      ("Konsumsi peserta pelatihan", "Katering Contoh", "11/05/2026", 1800000, (0, 0, 0, 0)),
      ("Modul pelatihan cetak", "Percetakan Contoh", "08/05/2026", 900000, (0, 0, 0, 0)),
    ),
    perjalanan: (
      ("Transportasi tim ke lokasi mitra", "Nama Ketua", "04-09/2026", 1200000, (0, 0, 0, 0)),
    ),
    luaran: (
      ("Publikasi jurnal pengabdian", "Pengelola Jurnal Contoh", "20/10/2026", 500000, (0, 0, 0, 0)),
      ("Pengurusan ISBN modul", "Penerbit Contoh", "05/10/2026", 600000, (0, 0, 0, 0)),
      ("Produksi video kegiatan", "Nama Videografer", "30/09/2026", 800000, (0, 0, 16000, 0)),
    ),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
  penanda-tangan: (
    (jabatan: [Pejabat Pembuat Komitmen], nama: "Nama PPK", nip: "000000000000000000"),
    (jabatan: [Bendahara Pengeluaran], nama: "Nama Bendahara", nip: "000000000000000000"),
    (jabatan: [Pemegang Uang Muka Kerja / Ketua Tim], nama: "Nama Ketua, S.Kom., M.Kom.", nip: "000000000000000000"),
  ),
)

#lampiran(halaman-baru: false)[(4) Lampiran Surat Perintah Bayar]

// Unduh format Surat Perintah Bayar di s.itk.ac.id/spj2026, isi, pindai,
// lalu tempel: #image("spb.png", width: 100%).
#kotak-gambar(tinggi: 6cm)[Pindaian Surat Perintah Bayar (format: s.itk.ac.id/spj2026)]

#lampiran[(5) Lampiran Kuitansi ITK]

// Hanya bila ada kuitansi/nota tanpa stempel atau nama toko.
// Format kuitansi: s.itk.ac.id/spj2026.
#kotak-gambar(tinggi: 6cm)[Pindaian kuitansi ITK (hanya untuk nota tanpa stempel atau nama toko)]

#lampiran[(6) Lampiran Nota/Kuitansi/Bukti Bayar Asli]

#kotak-gambar(tinggi: 6cm)[Pindaian nota, kuitansi, atau bukti bayar asli]

#lampiran[(7) Lampiran Berita Acara Serah Terima]

// Ajukan nomor surat dan tanda tangan Kepala LPPM melalui
// https://s.itk.ac.id/pengajuansurat_lppm. Kop surat ITK: s.itk.ac.id/kopsurat;
// simpan sebagai gambar lalu isi kop: image("kop-itk.png", width: 100%).
// Barang: ("Nama barang", jumlah, harga satuan).
#berita-acara-serah-terima(
  nomor: "...",
  hari-tanggal: [Senin tanggal 28 September 2026],
  skema: "PPK",
  tahun: 2026,
  penyerah: (nama: "Nama Ketua, S.Kom., M.Kom.", jabatan: "Ketua Tim Pengabdian", alamat: "Institut Teknologi Kalimantan, Balikpapan", nip: "000000000000000000"),
  penerima: (nama: "Nama Ketua Kelompok Mitra", jabatan: "Ketua Kelompok UMKM", alamat: "Kelurahan Contoh, Kota Balikpapan", nip: "0000000000000000"),
  barang: (
    ("Tablet kasir", 3, 2500000),
    ("Printer struk termal", 3, 600000),
    ("Penguat sinyal (router 4G)", 1, 600000),
  ),
  kepala-lppm: (nama: "Nama Kepala LPPM ITK", nip: "000000000000000000"),
)

#lampiran[(8) Lampiran Form Identifikasi TTG]

// Isi bila kegiatan menghasilkan Teknologi Tepat Guna; hapus bila tidak ada.
#identifikasi-ttg(
  nama-alat: [Paket Kasir Digital UMKM],
  deskripsi: [Tablet dengan aplikasi kasir daring dan printer struk untuk mencatat penjualan dan stok harian.],
  manfaat: [Mencatat penjualan secara otomatis, menghitung laba harian, dan memantau stok; dapat bekerja luring.],
  pembuat: [Nama Ketua, S.Kom., M.Kom. (ketua); Nama Anggota 1, S.E., M.M.; Nama Anggota 2, S.T., M.T.],
  judul-kegiatan: data.judul,
  skema: [PPK],
  prodi-ketua: [Sistem Informasi],
  bahan: [Tablet 10 inci, printer struk termal 58 mm, router 4G, aplikasi kasir daring.],
  ketua: (nama: "Nama Ketua, S.Kom., M.Kom.", nip: "000000000000000000"),
  tempat-tanggal: [Balikpapan, ... 2026],
)

#lampiran[(9) Lampiran Daftar Nama Mahasiswa Terlibat]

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

#lampiran[(10) Lampiran Contoh Kuesioner Pengabdian kepada Masyarakat]

// Pernyataan dapat diganti lewat kuesioner-mitra(pertanyaan: (...)).
#kuesioner-mitra()

#lampiran[(11) Lampiran Form Usulan Revisi Perubahan Anggaran Pengabdian kepada Masyarakat]

// Isi bila ada perubahan anggaran; hapus lampiran ini bila tidak ada.
// Format baris sama dengan justifikasi anggaran.
#let upah-jasa = (
  ("Tenaga pendamping lapangan", 2, 4, 3, 2, 25000),
  ("Teknisi instalasi perangkat", 1, 2, 2, 4, 25000),
)
#let pelatihan = (
  ("Konsumsi peserta pelatihan", 60, "orang-sesi", 30000),
  ("Modul pelatihan cetak", 30, "eksemplar", 30000),
)
#let perjalanan = (("Transportasi tim ke lokasi mitra", 12, "kali", 100000),)
#let luaran = (
  ("Biaya publikasi jurnal pengabdian", 1, "artikel", 500000),
  ("Pengurusan ISBN modul", 1, "judul", 600000),
  ("Produksi video aftermovie kegiatan", 1, "paket", 800000),
)
#form-revisi-anggaran(
  data,
  kontrak,
  semula: (
    upah-jasa: upah-jasa,
    teknologi-inovasi: (
      ("Tablet kasir untuk pencatatan penjualan", 3, "unit", 2500000),
      ("Printer struk termal", 3, "unit", 600000),
      ("Langganan aplikasi kasir daring", 12, "bulan", 150000),
      ("Kemasan berlabel dan kode QR", 300, "pcs", 5000),
    ),
    pelatihan: pelatihan,
    perjalanan: perjalanan,
    luaran: luaran,
  ),
  menjadi: (
    upah-jasa: upah-jasa,
    teknologi-inovasi: (
      ("Tablet kasir untuk pencatatan penjualan", 3, "unit", 2500000),
      ("Printer struk termal", 3, "unit", 600000),
      ("Langganan aplikasi kasir daring", 8, "bulan", 150000),
      ("Kemasan berlabel dan kode QR", 300, "pcs", 5000),
      ("Penguat sinyal (router 4G)", 1, "unit", 600000),
    ),
    pelatihan: pelatihan,
    perjalanan: perjalanan,
    luaran: luaran,
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
  mengetahui: (
    (jabatan: [Pejabat Pembuat Komitmen], nama: "Nama PPK", nip: "000000000000000000"),
    (jabatan: [Kepala LPPM ITK], nama: "Nama Kepala LPPM ITK", nip: "000000000000000000"),
  ),
)

#lampiran[(12) Lampiran Bukti Luaran Wajib]

// Tempel bukti, misalnya #image("bukti-jurnal.png", width: 80%).
#kotak-gambar[Tangkapan layar artikel terbit di jurnal pengabdian]

#lampiran[(13) Lampiran Bukti Luaran Tambahan (Jika Ada)]

#kotak-gambar[Bukti luaran tambahan (hapus lampiran ini bila tidak ada)]
