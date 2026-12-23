// =========================================================
// TUGAS AKHIR SKRIPSI: format Institut Teknologi Kalimantan (Template TA 2025)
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
  judul: "Analisis Sentimen Ulasan Aplikasi Layanan Publik Menggunakan Metode Naive Bayes",
  judul-inggris: "Sentiment Analysis of Public Service Application Reviews Using the Naive Bayes Method",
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
  jenis: "Skripsi",
  tahap: "laporan",
  data: data,
  // true: tambahkan sampul belakang (biodata) dan punggung buku di akhir PDF.
  sampul-cetak: true,
  // true: cetak bolak-balik, setiap bagian dimulai di halaman kanan.
  bolak-balik: false,
  kata-pengantar: [
    Puji syukur kepada Tuhan Yang Maha Esa atas berkat dan anugerah-Nya sehingga penulis dapat menyelesaikan skripsi yang berjudul:

    #align(center, strong["#upper(data.judul)"])

    Laporan tugas akhir ini merupakan salah satu syarat yang harus ditempuh untuk menyelesaikan Program Sarjana di Program Studi #data.prodi, Jurusan #data.jurusan, Fakultas #data.fakultas Institut Teknologi Kalimantan (ITK) Balikpapan. Untuk itu penulis mengucapkan terima kasih yang sebesar-besarnya kepada:

    + Bapak/Ibu #data.pembimbing-utama.nama selaku Dosen Pembimbing Utama dan Bapak/Ibu #data.pembimbing-pendamping.nama selaku Dosen Pembimbing Pendamping.
    + Bapak/Ibu Nama Koordinator Prodi selaku Koordinator Program Studi #data.prodi.
    + Semua pihak yang terlibat dalam penyusunan laporan tugas akhir ini.

    Penulis menyadari bahwa penyusunan skripsi ini masih jauh dari sempurna, karena itu penulis mengharapkan segala kritik dan saran yang membangun. Semoga tugas akhir ini dapat bermanfaat bagi kita semua.
  ],
  // Panduan: 200-350 kata dalam satu paragraf, spasi tunggal. Proposal:
  // permasalahan, tujuan, dan metode. Laporan: ditambah hasil dan kesimpulan.
  // Istilah asing ditulis miring, misalnya _machine learning_.
  abstrak: (
    isi: [Abstrak merupakan ikhtisar suatu tugas akhir yang memuat permasalahan, tujuan, metode penelitian, hasil, dan kesimpulan. Abstrak dibuat untuk memudahkan pembaca mengerti secara cepat isi tugas akhir untuk memutuskan apakah perlu membaca lebih lanjut atau tidak. Abstrak untuk proposal TA berisi permasalahan, tujuan, dan metode penelitian, sedangkan pada laporan TA berisi permasalahan, tujuan, metode penelitian, hasil, dan kesimpulan. Jumlah kata pada abstrak adalah 200 sampai 350 kata. Penulisan abstrak hanya pada satu paragraf dengan spasi tunggal. Setiap penggunaan bahasa asing harus ditulis miring, misalnya _naive Bayes classifier_.],
    // Maksimal 5 kata kunci; satu kata kunci boleh lebih dari satu kata.
    kata-kunci: ("analisis sentimen", "naive Bayes", "ulasan aplikasi", "layanan publik", "klasifikasi teks"),
  ),
  abstract: (
    isi: [The abstract must be written in English. It summarises the problems, objectives, and research methods for a thesis proposal, and the problems, objectives, research methods, results, and conclusions for a thesis report. The abstract helps readers quickly understand the content of the final project and decide whether to read further. It contains 200 to 350 words in a single paragraph with single line spacing.],
    keywords: ("sentiment analysis", "naive Bayes", "application reviews", "public services", "text classification"),
  ),
  // Daftar notasi: (notasi, keterangan, satuan). Tulis none jika tidak ada.
  notasi: (
    ($P(c | d)$, [Peluang kelas $c$ untuk dokumen $d$], [--]),
    ($n$, [Jumlah data latih], [dokumen]),
    ($t$, [Waktu komputasi], [detik]),
  ),
)

// Panduan: pengantar singkat isi bab, lalu latar belakang, perumusan masalah,
// tujuan, manfaat, batasan, dan kerangka penelitian.
= Pendahuluan

Pada pengantar bab ini merupakan deskripsi singkat dari isi bab 1 Pendahuluan. Isi bab 1 Pendahuluan meliputi latar belakang, perumusan masalah, tujuan penelitian, manfaat penelitian, batasan penelitian, dan kerangka penelitian. Penjelasannya harus singkat, lengkap, dan dapat dimengerti oleh pembaca.

== Latar Belakang

Latar belakang menyajikan konteks penelitian, untuk apa penelitian ini dilakukan, dan hal apa yang mengarahkan penelitian ini. Di sini diuraikan dalam keadaan bagaimana topik ini dilakukan.

Latar belakang memuat studi awal atau berbagai teori utama yang relevan dan baru (_recent_) yang dipadukan sehingga mengerucut pada suatu persoalan unik yang kemudian disusun dalam bentuk perumusan masalah. Lazimnya bagian ini diawali dengan menguraikan kesenjangan, teoretik ataupun praktik, antara harapan dan kenyataan @penulis2024jurnal.

== Perumusan Masalah

Dalam subbab ini, permasalahan yang akan diselesaikan dirumuskan secara jelas, tajam, dan menyeluruh. Perumusan masalah harus mencantumkan fokus utama penelitian serta pertanyaan penelitian yang akan dijawab, disertai landasan yang kuat dari studi pendahuluan maupun teori utama yang relevan. Perumusan masalah dijelaskan dalam bentuk poin:

+ Rumusan masalah A.
+ Rumusan masalah B.
+ Dan seterusnya.

== Tujuan Penelitian

Tujuan penelitian dan target yang ingin dicapai dinyatakan secara singkat dan jelas sesuai dengan permasalahan yang telah dirumuskan. Penelitian dapat bertujuan untuk menjajaki, menguraikan, menjelaskan, membuktikan, atau menerapkan suatu konsep, hipotesis, atau gejala. Tujuan penelitian dijelaskan dalam bentuk poin:

+ Tujuan penelitian A.
+ Tujuan penelitian B.
+ Dan seterusnya.

== Manfaat Penelitian

Pada subbab ini dicantumkan manfaat, kegunaan khusus, atau dampak kemanfaatan yang diharapkan dari hasil penelitian. Manfaat penelitian dijelaskan dalam bentuk poin:

+ Manfaat penelitian A.
+ Manfaat penelitian B.
+ Dan seterusnya.

== Batasan Penelitian

Batasan penelitian merupakan penjelasan mengenai ruang lingkup yang sengaja ditentukan oleh peneliti, agar penelitian menjadi lebih fokus, terarah, dan dapat diselesaikan sesuai dengan keterbatasan waktu serta sumber daya yang tersedia.

== Kerangka Penelitian

Kerangka penelitian menjelaskan _state of the art_ serta kaitannya dengan rencana penelitian yang diusulkan, sehingga pembaca memperoleh gambaran yang jelas mengenai keterbaruan (_novelty_) penelitian ini. Kerangka penelitian dapat disajikan dalam bentuk diagram _fishbone_ atau _mind map_.

= Tinjauan Pustaka

Pada pengantar bab ini merupakan deskripsi singkat dari isi bab 2 Tinjauan Pustaka. Isi bab 2 meliputi pustaka atau teori pertama, kedua, ketiga, dan seterusnya, serta penelitian terdahulu.

== Pustaka/Teori I

Berikut adalah contoh penulisan sitasi suatu penelitian dengan dua penulis @peneliti2023prosiding. Setiap tabel harus disebut dalam paragraf, misalnya @tab:contoh. Judul tabel ditulis di atas tabel dengan format _Capitalize Each Word_, sedangkan isi tabel memakai spasi tunggal.

#figure(
  table(
    columns: (auto, 1fr, auto, auto),
    align: (left, left, center, center),
    table.header([Model], [Kegunaan], [Akurasi (%)], [Waktu (detik)]),
    [Naive Bayes], [Klasifikasi teks berbasis peluang], [84,2], [0,8],
    [_Support Vector Machine_], [Klasifikasi dengan batas keputusan], [86,9], [4,1],
    [Regresi Logistik], [Klasifikasi biner dan multikelas], [85,1], [2,3],
  ),
  caption: [Contoh Penulisan Tabel Perbandingan Model #super[\*)]],
) <tab:contoh>

#text(size: 10pt)[#super[\*)] Sumber data tabel ditulis di bawah tabel, jika ada @pengarang2022buku.]

== Pustaka/Teori II

Berikut adalah contoh penulisan sitasi suatu penelitian dengan lebih dari dua penulis @penulis2024jurnal. Judul gambar ditulis di bawah gambar, dan gambar tidak boleh diberi bingkai. Contohnya dapat dilihat pada @gbr:arsitektur.

#figure(
  kotak-gambar[Ganti dengan gambar Anda (lihat petunjuk nomor 5 di atas)],
  caption: [Arsitektur sistem klasifikasi sentimen @penulis2024jurnal],
) <gbr:arsitektur>

== Pustaka/Teori III

Sebuah teori dapat diuraikan dalam beberapa bagian. Contoh penulisan lebih dari satu sitasi sekaligus adalah sebagai berikut @peneliti2023prosiding @pengarang2022buku.

=== Pustaka III Bagian 1

Setiap persamaan diberi nomor yang diawali nomor bab, dan notasinya dicantumkan pada Daftar Notasi. Persamaan harus disebut dalam paragraf, misalnya @eq:bayes.

$ P(c | d) = (P(d | c) thin P(c)) / P(d) $ <eq:bayes>

=== Pustaka III Bagian 2

Bagian berikutnya menguraikan teori pendukung lain yang relevan dengan penelitian.

== Penelitian Terdahulu

Berikut adalah rangkuman hasil penelitian terdahulu yang memiliki keterkaitan dengan penelitian yang dilakukan, diurutkan sesuai tahun publikasi.

#figure(
  table(
    columns: (auto, auto, 1fr),
    table.header([No.], [Penulis dan Tahun], [Hasil]),
    [1], [Peneliti dan Dua (2023)], [Metode: contoh metode pertama. \ Hasil: contoh ringkasan hasil penelitian.],
    [2], [Penulis dkk. (2024)], [Metode: contoh metode kedua. \ Hasil: contoh ringkasan hasil penelitian.],
  ),
  caption: [Penelitian Terdahulu],
)

= Metode Penelitian

Pada pengantar bab ini merupakan deskripsi singkat dari isi bab 3 Metode Penelitian. Isi akan beragam tergantung spesifikasi penelitian dan kekhasan program studi, namun konten yang wajib ada adalah garis besar penelitian, diagram alir penelitian, prosedur penelitian, dan variabel penelitian.

== Garis Besar Penelitian

Garis besar penelitian berisi penjelasan umum yang disusun dalam bentuk rangkuman dari metode penelitian yang digunakan, sebanyak satu halaman.

== Diagram Alir Penelitian

Diagram alir penelitian ditunjukkan pada @gbr:alur.

#figure(
  diagram-alir(
    [Mulai],
    [Studi literatur],
    [Pengumpulan data ulasan],
    [Prapemrosesan teks],
    [Pelatihan dan pengujian model],
    [Analisis hasil],
    [Selesai],
  ),
  caption: [Diagram alir penelitian],
) <gbr:alur>

== Prosedur Penelitian

=== Prosedur A

Langkah awal dalam tahap ini adalah menyusun ... dan seterusnya.

=== Prosedur B

Langkah awal dalam tahap ini adalah menyusun ... dan seterusnya.

== Variabel Penelitian

Variabel yang digunakan dalam penelitian ini ditunjukkan pada @tab:variabel.

#figure(
  table(
    columns: (auto, 1fr),
    table.header([Variabel], [Variasi Nilai]),
    [Rasio data latih], [60%; 70%; 80%],
    [Jumlah fitur], [1.000; 2.000; 5.000],
  ),
  caption: [Variabel Penelitian],
) <tab:variabel>

// Panduan: subbab ini hanya muncul pada tahap proposal.
#khusus-proposal[
  == Rencana Jadwal Penelitian

  Rencana jadwal pelaksanaan penelitian dimulai dari seminar proposal hingga penyusunan laporan TA dan sidang TA.

  #figure(
    table(
      columns: (1fr, ..range(6).map(_ => 0.9cm)),
      align: (left, ..range(6).map(_ => center)),
      table.header([Kegiatan], [1], [2], [3], [4], [5], [6]),
      ..(
        ("Seminar proposal", (1,)),
        ("Pengumpulan data", (1, 2)),
        ("Pengolahan dan analisis", (2, 3, 4)),
        ("Penyusunan laporan", (4, 5)),
        ("Sidang tugas akhir", (6,)),
      ).map(((kegiatan, bulan)) => (
        [#kegiatan],
        ..range(1, 7).map(b => table.cell(fill: if b in bulan { luma(200) } else { none })[]),
      )).flatten(),
    ),
    caption: [Rencana Jadwal Penelitian (Bulan ke-)],
  )
]

= Hasil dan Pembahasan

Hasil dan pembahasan berisi hasil penelitian untuk menjawab tujuan penelitian dan hipotesis. Bagian ini menyajikan data penelitian, menganalisis temuan, serta menghubungkannya dengan teori atau penelitian sebelumnya.

== Hasil dan Pembahasan I

Uraikan hasil pertama beserta analisisnya, lalu kaitkan dengan penelitian terdahulu @penulis2024jurnal @peneliti2023prosiding.

== Hasil dan Pembahasan II

Uraikan hasil kedua. Setiap grafik atau gambar disebut dalam paragraf, misalnya @gbr:hasil.

#figure(
  kotak-gambar[Grafik hasil pengujian],
  caption: [Contoh grafik hasil pengujian],
) <gbr:hasil>

= Kesimpulan dan Saran

Penutup berisi kesimpulan dan saran. Bab ini merangkum hasil penelitian dan memberikan rekomendasi berdasarkan temuan yang diperoleh.

== Kesimpulan

Kesimpulan yang diperoleh dari hasil penelitian ini adalah:

+ Kesimpulan pertama yang menjawab tujuan penelitian pertama.
+ Kesimpulan kedua yang menjawab tujuan penelitian kedua.
+ Kesimpulan ketiga yang menjawab tujuan penelitian ketiga.

== Saran

Saran yang diperoleh dari hasil penelitian ini adalah:

+ Saran pertama untuk penelitian selanjutnya.
+ Saran kedua untuk penerapan hasil penelitian.

// Panduan: minimal 10 referensi, 70% terbitan 10 tahun terakhir, Harvard.
#judul-bagian[Daftar Pustaka]
#bibliography("pustaka.bib", style: "harvard-ta-itk.csl", title: none)

// Panduan: tambah atau hapus lampiran sesuai kebutuhan.
#lampiran[Data Penelitian]
Isi lampiran A.

#lampiran[Kode Program]
Isi lampiran B.

#lampiran[Dokumentasi]
Isi lampiran C.

#riwayat-penulis[
  #data.nama lahir di Balikpapan pada 1 Januari 2004. Pada tahun 2022 terdaftar sebagai mahasiswa Institut Teknologi Kalimantan (ITK) di Program Studi #data.prodi. Penulis menamatkan pendidikan sekolah dasar di SD Contoh (2010--2016), sekolah menengah pertama di SMP Negeri Contoh (2016--2019), dan sekolah menengah atas di SMA Negeri Contoh (2019--2022). Tugas akhir penulis yang berjudul "#data.judul" diselesaikan di bawah bimbingan #data.pembimbing-utama.nama dan #data.pembimbing-pendamping.nama pada tahun #data.tahun.
]
