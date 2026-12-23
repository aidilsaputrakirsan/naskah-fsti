// =========================================================
// TUGAS AKHIR PROYEK: format Institut Teknologi Kalimantan (Template TA 2025)
// Times New Roman (Liberation Serif) 12 pt, spasi 1,5, sitasi Harvard.
//
// Cara pakai:
// 1. Isi data di bawah: judul, identitas, pembimbing, dan penguji.
// 2. Pilih tahap: "proposal", "revisi-proposal", atau "laporan". Sampul,
//    lembar persetujuan/pengesahan, dan bagian khusus proposal menyesuaikan.
// 3. Ganti teks setiap bab. Teks contoh berisi panduan dari template resmi TA
//    ITK; komentar "// Panduan" tidak ikut tercetak.
// 4. Sitasi: tulis @kunci sesuai entri di pustaka.bib (ekspor BibTeX dari
//    Zotero/Mendeley). Gaya Harvard dan daftar pustaka diatur otomatis.
// 5. Gambar: unggah file ke proyek, lalu ganti kotak-gambar[...] dengan
//    image("nama-file.png", width: 80%).
// Seluruh isi di bawah adalah CONTOH (dummy).
// =========================================================

#import "ta-itk.typ": *

#let data = (
  judul: "Pengembangan Sistem Informasi Peminjaman Ruang Laboratorium Berbasis Web di Institut Teknologi Kalimantan",
  judul-inggris: "Development of a Web-Based Laboratory Room Booking Information System at Institut Teknologi Kalimantan",
  nama: "Nama Lengkap Mahasiswa",
  nim: "10221001",
  prodi: "Informatika",
  jurusan: "Matematika dan Teknologi Informasi",
  fakultas: "Sains dan Teknologi Informasi",
  // Singkatan fakultas untuk punggung buku: FSTI, FPB, atau FRTI.
  fakultas-singkat: "FSTI",
  gelar: "Sarjana Komputer (S.Kom.)",
  pembimbing-utama: (nama: "Nama Pembimbing Utama, S.Kom., M.Kom.", nip: "000000000000000000"),
  pembimbing-pendamping: (nama: "Nama Pembimbing Pendamping, S.T., M.T.", nip: "000000000000000000"),
  penguji-1: (nama: "Nama Penguji I, S.Kom., M.Cs.", nip: "000000000000000000"),
  penguji-2: (nama: "Nama Penguji II, S.Si., M.Si.", nip: "000000000000000000"),
  // Tanggal tanda tangan pernyataan; bulan dan tahun sesuai periode sidang TA.
  tanggal: "1 Juni 2026",
  bulan-tahun: "Juni 2026",
  tahun: 2026,
  // Untuk sampul belakang. Foto: unggah pas foto 4x6, lalu tulis namanya,
  // misalnya foto: "pas-foto.jpg".
  biodata: (
    ttl: "Balikpapan, 1 Januari 2004",
    alamat: "Jl. Soekarno-Hatta Km. 15, Karang Joang, Balikpapan",
    email: "10221001@student.itk.ac.id",
    foto: none,
  ),
)

#show: tugas-akhir.with(
  jenis: "Proyek",
  tahap: "laporan",
  data: data,
  // true: tambahkan sampul belakang (biodata) dan punggung buku di akhir PDF.
  sampul-cetak: true,
  // true: cetak bolak-balik, setiap bagian dimulai di halaman kanan.
  bolak-balik: false,
  kata-pengantar: [
    Puji syukur kepada Tuhan Yang Maha Esa atas berkat dan anugerah-Nya sehingga penulis dapat menyelesaikan tugas akhir proyek yang berjudul:

    #align(center, strong["#upper(data.judul)"])

    Laporan tugas akhir ini merupakan salah satu syarat yang harus ditempuh untuk menyelesaikan Program Sarjana di Program Studi #data.prodi, Jurusan #data.jurusan, Fakultas #data.fakultas Institut Teknologi Kalimantan (ITK) Balikpapan. Untuk itu penulis mengucapkan terima kasih yang sebesar-besarnya kepada:

    + Bapak/Ibu #data.pembimbing-utama.nama selaku Dosen Pembimbing Utama dan Bapak/Ibu #data.pembimbing-pendamping.nama selaku Dosen Pembimbing Pendamping.
    + Bapak/Ibu Nama Koordinator Prodi selaku Koordinator Program Studi #data.prodi.
    + Semua pihak yang terlibat dalam penyusunan laporan tugas akhir ini.

    Penulis menyadari bahwa penyusunan tugas akhir ini masih jauh dari sempurna, karena itu penulis mengharapkan segala kritik dan saran yang membangun. Semoga tugas akhir ini dapat bermanfaat bagi kita semua.
  ],
  // Panduan: 200-350 kata dalam satu paragraf, spasi tunggal. Proposal:
  // permasalahan, tujuan, dan metodologi. Laporan: ditambah kesimpulan dan
  // rekomendasi.
  // Istilah asing ditulis miring, misalnya _machine learning_.
  abstrak: (
    isi: [Abstrak merupakan ikhtisar suatu tugas akhir yang memuat permasalahan, tujuan, dan metodologi (abstrak proposal TA). Abstrak laporan TA berisi permasalahan, tujuan, metodologi, kesimpulan, dan rekomendasi. Abstrak dibuat untuk memudahkan pembaca mengerti secara cepat isi tugas akhir untuk memutuskan apakah perlu membaca lebih lanjut atau tidak. Jumlah kata pada abstrak adalah 200 sampai 350 kata. Penulisan abstrak hanya pada satu paragraf dengan spasi tunggal. Setiap penggunaan bahasa asing harus ditulis miring, misalnya _booking system_.],
    // Maksimal 5 kata kunci; satu kata kunci boleh lebih dari satu kata.
    kata-kunci: ("sistem informasi", "peminjaman ruang", "laboratorium", "aplikasi web", "proyek"),
  ),
  abstract: (
    isi: [The abstract summarises the problems, objectives, and methodology of the project (proposal), and the problems, objectives, methodology, conclusions, and recommendations (report). It helps readers quickly understand the content of the final project and decide whether to read further. It contains 200 to 350 words in a single paragraph with single line spacing.],
    keywords: ("information system", "room booking", "laboratory", "web application", "project"),
  ),
  // Daftar notasi: (notasi, keterangan, satuan). Tulis none jika tidak ada.
  notasi: (
    ($n$, [Jumlah pengguna sistem], [orang]),
    ($t$, [Waktu respons halaman], [detik]),
    ($k$, [Kapasitas ruang laboratorium], [orang]),
  ),
)

// Panduan: pengantar singkat isi bab, lalu latar belakang, rumusan masalah
// dan/atau objek yang dirancang, tujuan, batasan, urgensi, relevansi, kerangka
// penelitian, dan mitra (jika ada).
= Pendahuluan

Pada pengantar bab ini merupakan deskripsi singkat dari isi bab 1 Pendahuluan. Isi bab 1 Pendahuluan meliputi latar belakang, rumusan masalah dan/atau objek yang dirancang, tujuan, batasan proyek, urgensi, relevansi dengan industri atau akademik, serta kerangka penelitian. Jika ada mitra, sertakan perannya. Penjelasannya singkat, lengkap, dan dapat dimengerti oleh pembaca.

== Latar Belakang

Latar belakang tugas akhir berbentuk proyek dimulai dengan pengenalan masalah atau isu yang menjadi dasar dilakukannya proyek. Penulis harus menjelaskan secara umum apa yang mendorong dilakukannya proyek ini, baik dari segi kebutuhan, permasalahan yang ada, ataupun studi kasus. Penulis juga perlu menghubungkan proyek ini dengan penelitian atau teori-teori yang relevan untuk menunjukkan dasar ilmiah atau metodologi yang digunakan @penulis2024jurnal.

Terakhir, latar belakang proyek harus mencakup penjelasan tentang pentingnya proyek tersebut serta dampak yang diharapkan, baik bagi pengembangan ilmu pengetahuan, masyarakat, maupun sektor terkait.

== Rumusan Masalah dan/atau Objek yang Dirancang

Penulis perlu mengidentifikasi permasalahan yang menjadi dasar dilakukannya proyek, baik masalah praktis yang dihadapi oleh industri, masyarakat, atau bidang tertentu. Masalah yang dirumuskan harus spesifik, jelas, dan relevan dengan topik yang diangkat.

Dalam tugas akhir berbentuk proyek, objek yang dirancang harus dijelaskan secara terperinci, menggambarkan apa yang akan dikembangkan atau diciptakan, baik berupa produk, sistem, aplikasi, alat, atau prosedur baru.

== Tujuan

Tujuan tugas akhir berbentuk proyek harus disusun dengan jelas dan terukur, mencakup apa yang ingin dicapai melalui proyek tersebut. Tujuan harus spesifik, relevan dengan rumusan masalah, dan dapat diukur keberhasilannya, misalnya dengan indikator atau metrik tertentu seperti peningkatan efisiensi atau kepuasan pengguna.

== Batasan Proyek

Batasan proyek dijelaskan untuk menetapkan ruang lingkup yang jelas dan terfokus. Penulis merumuskan dengan tegas hal-hal yang menjadi fokus utama proyek, seperti teknologi, metodologi, atau objek yang dikembangkan, serta hal-hal yang tidak termasuk dalam proyek tersebut.

== Urgensi

Urgensi proyek menggambarkan pentingnya proyek dalam konteks masalah yang ada: mengapa proyek ini perlu dilakukan, baik dari segi kebutuhan praktis, inovasi, maupun kontribusinya terhadap perkembangan ilmu pengetahuan dan teknologi.

== Relevansi dengan Industri atau Akademik

Penulis mengidentifikasi relevansi proyek terhadap bidang studi atau industri terkait, serta menguraikan manfaat yang diharapkan. Kaitkan proyek dengan kebutuhan atau tantangan yang dihadapi industri atau dunia akademik, dan jelaskan bagaimana solusi yang diusulkan memberikan dampak positif.

== Kerangka Penelitian

Penulis merinci tahapan utama yang akan dilakukan, seperti analisis masalah, desain atau pengembangan objek, metode yang digunakan, serta teknik pengumpulan dan analisis data, termasuk pendekatan yang diambil (kualitatif, kuantitatif, atau gabungan keduanya).

// Panduan: opsional. Hapus subbab ini jika proyek tidak melibatkan mitra.
== Mitra (Opsional)

Mitra proyek bersifat opsional dan dapat ditambahkan jika proyek melibatkan kerja sama dengan pihak eksternal, seperti perusahaan, instansi, atau industri. Tuliskan nama mitra, perannya dalam proyek (pemberi data, sumber daya, atau kolaborator), dan kontribusi yang diberikan selama pelaksanaan proyek.

= Metodologi

Pada bab ini dipaparkan dan dibandingkan beberapa penelitian, teknologi, dan/atau metode yang mendukung penyelesaian proyek. Jika ada mitra, sertakan standar yang digunakan.

== Penelitian/Teknologi/Metode

Penulis menjelaskan pendekatan yang digunakan untuk melaksanakan proyek, termasuk metode penelitian, teknologi, atau penelitian yang mendukung pengembangan proyek @peneliti2023prosiding. Jelaskan pula teknologi atau alat yang digunakan, seperti perangkat lunak, perangkat keras, atau sistem tertentu, beserta alasan pemilihannya. Perbandingan dapat disajikan dalam tabel seperti @tab:perbandingan.

#figure(
  table(
    columns: (auto, 1fr, 1fr),
    table.header([Teknologi], [Kelebihan], [Kekurangan]),
    [Teknologi A], [Contoh kelebihan teknologi A], [Contoh kekurangan teknologi A],
    [Teknologi B], [Contoh kelebihan teknologi B], [Contoh kekurangan teknologi B],
  ),
  caption: [Perbandingan Teknologi yang Dipertimbangkan],
) <tab:perbandingan>

// Panduan: opsional, hanya jika ada mitra.
== Standar Mitra (Opsional)

Penulis dapat mencantumkan standar atau peran mitra yang relevan, misalnya standar teknis atau prosedural yang diterapkan mitra, serta pengaruhnya terhadap jalannya proyek dan pencapaian hasil.

= Rancangan Proyek

Pada bab ini, rancangan proyek diuraikan dengan mencakup garis besar proyek, diagram alir, prosedur, desain, kebutuhan sumber daya, serta rencana jadwal proyek. Jika proyek dilakukan secara kolaboratif, jelaskan pula kontribusi masing-masing mitra.

== Garis Besar Proyek

Bagian ini memberikan gambaran singkat tentang apa yang akan dilakukan, hasil yang ingin dicapai, dan keluaran proyek. Informasi dalam garis besar proyek menjadi dasar penyusunan diagram alir pada tahap berikutnya.

== Diagram Alir atau Flowchart

Diagram alir adalah representasi grafis dari alur kerja atau langkah-langkah yang akan dilalui berdasarkan garis besar proyek, seperti pada @gbr:alur. Setiap tahapan dalam diagram alir dijabarkan secara rinci pada bagian prosedur.

#figure(
  diagram-alir(
    [Mulai],
    [Analisis kebutuhan],
    [Perancangan sistem],
    [Implementasi],
    [Pengujian],
    [Serah terima ke mitra],
    [Selesai],
  ),
  caption: [Diagram alir pelaksanaan proyek],
) <gbr:alur>

== Prosedur

Prosedur adalah penjelasan teks dari langkah-langkah pada diagram alir. Setiap tahapan diuraikan lebih rinci, mencakup langkah teknis spesifik, persyaratan operasional, kondisi proses, dan kontrol kualitas yang diperlukan.

== Desain

Bagian ini menjelaskan rancangan teknis atau konseptual proyek secara detail, termasuk spesifikasi desain, diagram sistem, skema, atau _blueprint_. Untuk proyek rekayasa, tambahkan gambar teknik atau model 3D. Untuk proyek nonteknis, jelaskan desain program, strategi, atau kerangka kerja.

#figure(
  kotak-gambar[Ganti dengan gambar rancangan (lihat petunjuk nomor 5 di atas)],
  caption: [Contoh rancangan arsitektur sistem],
)

== Sumber Daya

Jelaskan semua sumber daya yang diperlukan untuk pelaksanaan proyek, meliputi:

+ Sumber daya manusia: tim pelaksana, peran, dan keahlian.
+ Material/bahan: bahan baku, komponen elektronik, atau bahan pendukung lainnya.
+ Alat dan perangkat: perangkat lunak (misalnya MATLAB, AutoCAD), perangkat keras (misalnya mikrokontroler, sensor), atau alat laboratorium.
+ Anggaran: rincian biaya per item (opsional, dapat dipindahkan ke lampiran).

// Panduan: subbab ini hanya muncul pada tahap proposal.
#khusus-proposal[
  == Rencana Jadwal

  Rencana jadwal memuat _timeline_ pelaksanaan proyek dalam bentuk tabel atau diagram Gantt, mencakup tahapan perencanaan, pengadaan bahan, implementasi, pengujian, dan penyusunan laporan. Pastikan jadwal realistis dan sesuai dengan batas waktu yang ditetapkan institusi.

  #figure(
    table(
      columns: (1fr, ..range(6).map(_ => 0.9cm)),
      align: (left, ..range(6).map(_ => center)),
      table.header([Kegiatan], [1], [2], [3], [4], [5], [6]),
      ..(
        ("Perencanaan", (1,)),
        ("Pengadaan bahan", (1, 2)),
        ("Implementasi", (2, 3, 4)),
        ("Pengujian", (4, 5)),
        ("Penyusunan laporan", (5, 6)),
      ).map(((kegiatan, bulan)) => (
        [#kegiatan],
        ..range(1, 7).map(b => table.cell(fill: if b in bulan { luma(200) } else { none })[]),
      )).flatten(),
    ),
    caption: [Rencana Jadwal Proyek (Bulan ke-)],
  )
]

= Hasil Proyek

Bab ini menyajikan penyelesaian masalah praktis melalui penerapan metode. Hasil proyek dianalisis dan dievaluasi pencapaiannya. Jika ada mitra, tambahkan relevansi solusi dengan kebutuhan mitra; jika proyek independen, fokus pada efektivitas dan inovasi.

== Hasil dan Pembahasan A

Uraikan hasil pertama beserta analisis dan evaluasi pencapaiannya.

== Hasil dan Pembahasan B

Uraikan hasil berikutnya. Setiap tabel dan gambar disebut dalam paragraf.

= Penutup

Bab penutup berisi kesimpulan dan rekomendasi. Kesimpulan merangkum pencapaian proyek dan tingkat keberhasilannya, sedangkan rekomendasi dapat mencakup pengembangan lanjutan, validasi tambahan, atau penerapan yang lebih luas.

== Kesimpulan

+ Kesimpulan pertama yang menjawab tujuan proyek pertama.
+ Kesimpulan kedua yang menjawab tujuan proyek kedua.

== Rekomendasi

+ Rekomendasi pengembangan lanjutan.
+ Rekomendasi penerapan yang lebih luas.

// Panduan: daftar pustaka dikelola dengan Zotero/Mendeley, gaya Harvard, dan
// setiap pustaka harus dikutip dalam teks, tabel, atau gambar.
#judul-bagian[Daftar Pustaka]
#bibliography("pustaka.bib", style: "harvard-ta-itk.csl", title: none)

// Panduan: data pendukung yang tidak dicantumkan di isi, misalnya tabulasi
// data, metode perhitungan, atau data sekunder. Tambah atau hapus seperlunya.
#lampiran[Dokumen Kebutuhan Pengguna]
Isi lampiran A.

#lampiran[Rincian Anggaran]
Isi lampiran B.

#lampiran[Dokumentasi Kegiatan]
Isi lampiran C.

#riwayat-penulis[
  #data.nama lahir di Balikpapan pada 1 Januari 2004. Pada tahun 2022 terdaftar sebagai mahasiswa Institut Teknologi Kalimantan (ITK) di Program Studi #data.prodi. Penulis menamatkan pendidikan sekolah dasar di SD Contoh (2010--2016), sekolah menengah pertama di SMP Negeri Contoh (2016--2019), dan sekolah menengah atas di SMA Negeri Contoh (2019--2022). Tugas akhir penulis yang berjudul "#data.judul" diselesaikan di bawah bimbingan #data.pembimbing-utama.nama dan #data.pembimbing-pendamping.nama pada tahun #data.tahun.
]
