// =========================================================
// PROPOSAL PENGABDIAN KEPADA MASYARAKAT: format LPPM ITK 2026
// Times New Roman (Liberation Serif) 12 pt, spasi 1,15, sitasi Vancouver.
// Cetak: dijilid langsung soft cover dengan sampul berwarna hijau.
//
// Cara pakai:
// 1. Isi data kegiatan dan halaman pengesahan di bawah.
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
  tahun: 2026,
)

#show: dokumen-lppm.with(
  jenis: "PROPOSAL PENGABDIAN KEPADA MASYARAKAT",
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
    // Mitra pengabdian wajib diisi.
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

// Rincian anggaran dipakai di bagian Anggaran (ringkas) dan di Lampiran (1)
// (rinci). Baris biasa: ("Uraian", banyak, "satuan", harga satuan).
// Upah dan jasa memakai format tim:
// ("Tim", orang, minggu/bulan, bulan kerja, jam/minggu, tarif/jam).
// Batas persentase tiap komponen diperiksa otomatis.
#let rincian = (
  upah-jasa: (
    ("Tenaga pendamping lapangan", 2, 4, 3, 2, 25000),
    ("Teknisi instalasi perangkat", 1, 2, 2, 4, 25000),
  ),
  teknologi-inovasi: (
    ("Tablet kasir untuk pencatatan penjualan", 3, "unit", 2500000),
    ("Printer struk termal", 3, "unit", 600000),
    ("Langganan aplikasi kasir daring", 12, "bulan", 150000),
    ("Kemasan berlabel dan kode QR", 300, "pcs", 5000),
  ),
  pelatihan: (
    ("Konsumsi peserta pelatihan", 60, "orang-sesi", 30000),
    ("Modul pelatihan cetak", 30, "eksemplar", 30000),
  ),
  perjalanan: (
    ("Transportasi tim ke lokasi mitra", 12, "kali", 100000),
  ),
  luaran: (
    ("Biaya publikasi jurnal pengabdian", 1, "artikel", 500000),
    ("Pengurusan ISBN modul", 1, "judul", 600000),
    ("Produksi video aftermovie kegiatan", 1, "paket", 800000),
  ),
)

// Panduan: tidak lebih dari 500 kata: latar belakang kegiatan, solusi
// permasalahan, metode pelaksanaan, dan luaran yang ditargetkan. Kata kunci
// maksimal 5 kata.
#bagian[Ringkasan]

Kelompok UMKM olahan ikan di Kelurahan Contoh memproduksi abon dan kerupuk ikan, tetapi pencatatan penjualan masih manual dan pemasaran hanya mengandalkan pembeli sekitar. Kegiatan ini menawarkan dua solusi: penerapan aplikasi kasir digital untuk pencatatan penjualan dan stok, serta pelatihan pemasaran daring melalui lokapasar dan media sosial. Metode pelaksanaan meliputi sosialisasi, pelatihan, penerapan teknologi, pendampingan dan evaluasi, serta rencana keberlanjutan. Luaran yang ditargetkan adalah artikel pada jurnal pengabdian, modul ber-ISBN, artikel di laman ITK, dan video kegiatan.

*Kata kunci:* UMKM; olahan ikan; pencatatan digital; pemasaran daring; pemberdayaan

// Panduan: maksimal 1000 kata: analisis situasi dan permasalahan mitra,
// kondisi eksisting dan akibatnya, serta spesifikasi khusus terkait skema.
// Uraikan kondisi mitra secara rinci. Mitra produktif: bahan, proses dan
// kapasitas produksi, produk, distribusi, manajemen usaha, pemasaran, sarana
// dan prasarana. Mitra nonproduktif: sosial-ekonomi, tingkat keberdayaan, dan
// aksesibilitas. Kaitkan tujuan dengan SDGs, IKU, Asta Cita, dan RIRN.
= Pendahuluan

== Analisis Situasi

Kelompok mitra beranggotakan 12 pelaku usaha rumahan yang mengolah ikan tangkapan nelayan setempat. Produksi rata-rata 40 kg abon per bulan dengan penjualan langsung di rumah dan titip jual di warung @contoh2024jurnal.

== Permasalahan Mitra

+ Pencatatan penjualan dan stok masih di buku tulis sehingga laba tidak dapat dihitung dengan pasti.
+ Pemasaran terbatas pada pembeli sekitar; mitra belum memiliki akun lokapasar.
+ Kemasan belum mencantumkan informasi produk yang lengkap.

== Tujuan Kegiatan

Meningkatkan kemampuan manajemen usaha dan jangkauan pemasaran mitra, sejalan dengan SDG 1 (tanpa kemiskinan), SDG 8 (pekerjaan layak dan pertumbuhan ekonomi), dan SDG 17 (kemitraan).

// Panduan: maksimal 1500 kata: permasalahan prioritas dalam bentuk poin
// sesuai kesepakatan dengan mitra (lengkap dengan sub-permasalahan) dan solusi
// yang ditawarkan. Mitra produktif minimal 1 aspek (produksi, pemasaran,
// dan/atau manajemen). Jelaskan dampak dan manfaat sosial-ekonomi, target
// luaran setiap solusi dengan indikator terukur (tabel), keterkaitan dengan
// riset tim pengusul, dan gambaran teknologi/inovasi (gambar, spesifikasi,
// ukuran, kegunaan).
= Solusi Permasalahan

== Permasalahan Prioritas dan Solusi

#figure(
  tabel-bernomor(
    kepala: ([Aspek], [Permasalahan Prioritas], [Solusi yang Ditawarkan]),
    lebar: (0.8fr, 1.5fr, 1.7fr),
    ([Manajemen], [Pencatatan penjualan dan stok manual], [Penerapan aplikasi kasir digital pada tablet beserta pelatihan pembukuan sederhana]),
    ([Pemasaran], [Jangkauan pasar terbatas], [Pelatihan pemasaran daring, pembuatan akun lokapasar, dan foto produk]),
    ([Produksi], [Kemasan kurang informatif], [Desain ulang label kemasan dengan kode QR]),
  ),
  caption: [Permasalahan prioritas mitra dan solusi],
)

== Target Luaran dan Indikator Capaian

#figure(
  tabel-bernomor(
    kepala: ([Solusi], [Indikator Capaian], [Kondisi Awal], [Target]),
    lebar: (1.3fr, 1.6fr, 0.8fr, 0.8fr),
    ([Aplikasi kasir digital], [Anggota yang mencatat penjualan secara digital], [0 orang], [12 orang]),
    ([Pemasaran daring], [Akun lokapasar aktif], [0 akun], [3 akun]),
    ([Label kemasan], [Produk dengan label lengkap], [0 produk], [3 produk]),
  ),
  caption: [Indikator capaian setiap solusi],
)

== Gambaran Teknologi dan Inovasi

Tim pengusul telah mengembangkan aplikasi kasir sederhana pada penelitian sebelumnya @contoh2023prosiding. Aplikasi tersebut disesuaikan dengan kebutuhan mitra seperti pada @teknologi.

#figure(
  kotak-gambar[Skema teknologi: tablet kasir, aplikasi daring, printer struk, dan dasbor penjualan],
  caption: [Gambaran teknologi yang diterapkan],
) <teknologi>

// Panduan: maksimal 1500 kata: tahapan minimal sosialisasi, pelatihan,
// penerapan teknologi, pendampingan dan evaluasi, serta keberlanjutan
// program, disertai diagram alir (JPG/PNG). Jelaskan partisipasi mitra,
// metode evaluasi, strategi keberlanjutan, serta peran setiap anggota tim
// termasuk mahasiswa.
= Metode

Kegiatan dilaksanakan dalam lima tahap seperti pada @alir.

#figure(
  {
    set text(size: 10pt)
    let kotak(isi) = box(width: 10cm, inset: 7pt, radius: 4pt, stroke: 0.6pt, fill: rgb("#EEF6EE"), align(center, isi))
    stack(
      spacing: 4pt,
      kotak[Sosialisasi program kepada mitra],
      sym.arrow.b,
      kotak[Pelatihan pembukuan digital dan pemasaran daring],
      sym.arrow.b,
      kotak[Penerapan teknologi: instalasi tablet kasir dan aplikasi],
      sym.arrow.b,
      kotak[Pendampingan dan evaluasi (kuesioner sebelum dan sesudah)],
      sym.arrow.b,
      kotak[Keberlanjutan: kader digital dari anggota mitra],
    )
  },
  caption: [Diagram alir pelaksanaan kegiatan],
) <alir>

*Partisipasi mitra.* Mitra menyediakan tempat pelatihan, menghadirkan anggota, dan menunjuk dua kader digital.

*Evaluasi.* Kuesioner diberikan sebelum dan sesudah kegiatan untuk mengukur perubahan kemampuan mitra.

*Keberlanjutan.* Kader digital mendampingi anggota lain setelah kegiatan selesai; tim tetap memantau melalui grup pesan.

#figure(
  tabel-bernomor(
    kepala: ([Nama], [Peran], [Tugas]),
    lebar: (1.3fr, 0.8fr, 2fr),
    ([Nama Ketua], [Ketua], [Koordinasi, penerapan aplikasi kasir, penulisan artikel]),
    ([Nama Anggota 1], [Anggota], [Pelatihan pemasaran daring dan pembukuan]),
    ([Nama Anggota 2], [Anggota], [Instalasi perangkat dan dukungan teknis]),
    ([Mahasiswa (8 orang)], [Pendamping], [Pendampingan lapangan, dokumentasi, dan video kegiatan]),
  ),
  caption: [Pembagian tugas tim pengabdian],
)

// Panduan: luaran wajib dan tambahan sesuai skema, tahun capaian, dan status
// pencapaian (harus published di tahun yang sama), disertai target dan
// tautan luaran yang dituju.
= Luaran Kegiatan

#figure(
  tabel-bernomor(
    kepala: ([Luaran Kegiatan], [Status Pencapaian], [Keterangan]),
    lebar: (1.4fr, 1fr, 1.6fr),
    ([Seminar nasional], [Sudah dilaksanakan], [SEPAKAT (Seminar Nasional Pengabdian kepada Masyarakat LPPM ITK)]),
    ([Jurnal nasional], [Sudah diterbitkan (published)], [PIKAT (Jurnal Pengabdian kepada Masyarakat LPPM ITK)]),
    ([Modul ajar/buku], [Sudah ber-ISBN], [Modul pembukuan digital UMKM]),
    ([Artikel di laman ITK], [Sudah diterbitkan], [Website ITK/Prodi/Jurusan/LPPM]),
    ([Video aftermovie kegiatan], [Sudah diterbitkan], [YouTube/Instagram]),
  ),
  caption: [Rencana luaran kegiatan],
)

// Panduan: anggaran ringkas (total per uraian). Rinciannya ada di Lampiran (1)
// dan dihitung dari variabel `rincian` di atas.
#bagian[Anggaran]

#ringkasan-anggaran(rincian)

// Panduan: isi langsung tabel jadwal; baris boleh ditambah.
#bagian[Jadwal]

#jadwal(
  kolom-kegiatan: [Nama Kegiatan],
  kolom-bulan: [Bulan],
  ([Koordinasi dan sosialisasi dengan mitra], (1, 2)),
  ([Pengadaan dan instalasi perangkat], (2, 3)),
  ([Pelatihan pembukuan dan pemasaran daring], (3, 4)),
  ([Pendampingan dan evaluasi], (4, 5, 6, 7)),
  ([Penyusunan luaran dan laporan], (7, 8, 9)),
)

// Panduan: gaya Vancouver; hanya pustaka yang disitasi yang dicantumkan.
#bagian[Daftar Pustaka]

#bibliography("pustaka.bib", style: "vancouver.csl", title: none)

// Panduan: (1) Justifikasi Anggaran; (2) Susunan Organisasi Tim Pengusul dan
// Pembagian Tugas; (3) Biodata Ketua dan Anggota; (4) Surat Pernyataan Ketua
// Tim Pengusul; (5) Surat Pernyataan Kesediaan Mitra Pengabdian kepada
// Masyarakat; (6) Daftar Nama Mahasiswa Terlibat; (7) Peta Lokasi Mitra.
#pagebreak()
#bagian[Lampiran]

#lampiran(halaman-baru: false)[(1) Lampiran Justifikasi Anggaran Pengabdian kepada Masyarakat]

// Catatan LPPM: persentase alokasi dana dapat disesuaikan berdasarkan
// kebutuhan yang relevan.
#justifikasi-anggaran(rincian)

#lampiran[(2) Lampiran Susunan Organisasi Tim Pengusul dan Pembagian Tugas]

// Setiap baris: ([Nama], [Prodi/Jurusan], [Bidang keahlian dan tugas], jam per minggu)
#susunan-tim(
  ([Nama Ketua, S.Kom., M.Kom.], [Sistem Informasi / Matematika dan Teknologi Informasi], [Sistem informasi; koordinasi dan penerapan aplikasi kasir], 8),
  ([Nama Anggota 1, S.E., M.M.], [Bisnis Digital / Matematika dan Teknologi Informasi], [Pemasaran digital; pelatihan pemasaran daring], 6),
  ([Nama Anggota 2, S.T., M.T.], [Informatika / Matematika dan Teknologi Informasi], [Jaringan komputer; instalasi perangkat], 6),
)

#lampiran[(3) Lampiran Biodata Ketua dan Anggota]

#align(center, strong[Biodata Ketua dan Anggota Tim Pengabdian])
#v(0.5em)

// Isi satu biodata untuk ketua, lalu ulangi #biodata(...) untuk setiap anggota
// dengan judul: [Identitas Diri Anggota] dan nomor: 2, 3, dst.
#biodata(
  (
    nama: "Nama Ketua, S.Kom., M.Kom.",
    jenis-kelamin: "Perempuan",
    jabatan: "Asisten Ahli",
    nip: "000000000000000000",
    nidn: "0000000000",
    scholar: "https://scholar.google.com/citations?user=CONTOH",
    sinta: true,
    kedaireka: true,
    ttl: "Samarinda, 1 Januari 1991",
    email: "nama.ketua@lecturer.itk.ac.id",
    hp: "0812-0000-0000",
    alamat-kantor: "Jl. Soekarno Hatta Km 15, Karang Joang, Balikpapan",
    telp-kantor: "(0542) 0000000",
    lulusan: (s1: 8, s2: 0, s3: 0),
    matakuliah: ("Sistem Informasi Manajemen", "E-Bisnis"),
    pendidikan: (
      s1: ("Universitas Contoh", "Sistem Informasi", "2009/2013", "Judul skripsi contoh", "Nama Pembimbing"),
      s2: ("Institut Contoh", "Sistem Informasi", "2014/2016", "Judul tesis contoh", "Nama Pembimbing"),
    ),
    penelitian: (("2025", "Contoh judul penelitian aplikasi kasir UMKM", "ITK", "15"),),
    pengabdian: (("2024", "Contoh judul pengabdian literasi digital", "ITK", "10"),),
    artikel: (("2025", "Contoh judul artikel jurnal", "5/1", "Nama Jurnal Contoh"),),
    makalah: (),
    buku: (),
    hki: (),
    kebijakan: (),
    penghargaan: (),
  ),
  tempat-tanggal: [Balikpapan, ... 2026],
)

#lampiran[(4) Lampiran Surat Pernyataan Ketua Tim Pengusul]

#surat-pernyataan-ketua(
  data,
  (nama: "Nama Ketua, S.Kom., M.Kom.", nip: "000000000000000000", prodi: "Sistem Informasi"),
  tempat-tanggal: [Balikpapan, ... 2026],
)

#lampiran[(5) Lampiran Surat Pernyataan Kesediaan Mitra Pengabdian kepada Masyarakat]

#surat-kesediaan-mitra(
  data,
  (
    nama: "Nama Ketua Kelompok Mitra",
    jabatan: "Ketua Kelompok UMKM",
    identitas: "NIK 0000000000000000",
    instansi: "Kelompok UMKM Olahan Ikan Contoh",
    alamat: "Kelurahan Contoh, Kota Balikpapan",
  ),
  ketua: "Nama Ketua, S.Kom., M.Kom.",
  skema: "PPK / Dana ITK",
  jangka-waktu: "April 2026 s.d. Desember 2026",
  peran: [menyediakan tempat kegiatan, menghadirkan anggota kelompok, menunjuk kader digital, dan mengisi kuesioner evaluasi.],
  tempat-tanggal: [Balikpapan, ... 2026],
)

#lampiran[(6) Lampiran Daftar Nama Mahasiswa Terlibat]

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

#lampiran[(7) Lampiran Peta Lokasi Mitra]

// Ganti dengan tangkapan layar peta, misalnya
// #image("peta-lokasi.png", width: 90%).
#figure(
  kotak-gambar(tinggi: 9cm)[Tangkapan layar peta lokasi mitra (misalnya dari OpenStreetMap) beserta jarak dari kampus ITK],
  caption: [Peta Lokasi Mitra Pengabdian kepada Masyarakat],
)
