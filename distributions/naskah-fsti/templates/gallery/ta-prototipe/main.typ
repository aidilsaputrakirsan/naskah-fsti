// =========================================================
// TUGAS AKHIR PROTOTIPE: format Institut Teknologi Kalimantan (Template TA 2025)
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
  judul: "Rancang Bangun Prototipe Alat Pemantau Kualitas Air Tambak Berbasis Internet of Things",
  judul-inggris: "Design and Development of an Internet of Things Based Pond Water Quality Monitoring Prototype",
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
  jenis: "Prototipe",
  tahap: "laporan",
  data: data,
  // true: tambahkan sampul belakang (biodata) dan punggung buku di akhir PDF.
  sampul-cetak: true,
  // true: cetak bolak-balik, setiap bagian dimulai di halaman kanan.
  bolak-balik: false,
  kata-pengantar: [
    Puji syukur kepada Tuhan Yang Maha Esa atas berkat dan anugerah-Nya sehingga penulis dapat menyelesaikan tugas akhir prototipe yang berjudul:

    #align(center, strong["#upper(data.judul)"])

    Laporan tugas akhir ini merupakan salah satu syarat yang harus ditempuh untuk menyelesaikan Program Sarjana di Program Studi #data.prodi, Jurusan #data.jurusan, Fakultas #data.fakultas Institut Teknologi Kalimantan (ITK) Balikpapan. Untuk itu penulis mengucapkan terima kasih yang sebesar-besarnya kepada:

    + Bapak/Ibu #data.pembimbing-utama.nama selaku Dosen Pembimbing Utama dan Bapak/Ibu #data.pembimbing-pendamping.nama selaku Dosen Pembimbing Pendamping.
    + Bapak/Ibu Nama Koordinator Prodi selaku Koordinator Program Studi #data.prodi.
    + Semua pihak yang terlibat dalam penyusunan laporan tugas akhir ini.

    Penulis menyadari bahwa penyusunan tugas akhir ini masih jauh dari sempurna, karena itu penulis mengharapkan segala kritik dan saran yang membangun. Semoga tugas akhir ini dapat bermanfaat bagi kita semua.
  ],
  // Panduan: 200-350 kata dalam satu paragraf, spasi tunggal. Proposal:
  // permasalahan/objek, tujuan, potensi dampak, konsep desain, dan metode
  // implementasi. Laporan: ditambah pengujian, evaluasi, dan kesimpulan.
  // Istilah asing ditulis miring, misalnya _machine learning_.
  abstrak: (
    isi: [Abstrak merupakan ikhtisar suatu tugas akhir yang memuat permasalahan dan/atau objek yang dirancang, tujuan, potensi dampak fungsional/komersial, konsep desain, dan metode implementasi pada proposal tugas akhir. Pada laporan tugas akhir, selain yang ada di proposal ditambah dengan pengujian dan evaluasi, serta kesimpulan. Abstrak dibuat untuk memudahkan pembaca mengerti secara cepat isi tugas akhir serta memutuskan apakah perlu membaca lebih lanjut atau tidak. Jumlah kata pada abstrak adalah 200 sampai 350 kata dalam satu paragraf dengan spasi tunggal. Setiap penggunaan bahasa asing harus ditulis miring, misalnya _Internet of Things_.],
    // Maksimal 5 kata kunci; satu kata kunci boleh lebih dari satu kata.
    kata-kunci: ("prototipe", "Internet of Things", "kualitas air", "tambak", "sistem pemantauan"),
  ),
  abstract: (
    isi: [The abstract summarises the problems and/or objects designed, objectives, potential functional or commercial impact, design concepts, and implementation methods in the proposal. The report adds testing, evaluation, and conclusions. It helps readers quickly understand the content of the final project and decide whether to read further. It contains 200 to 350 words in a single paragraph with single line spacing.],
    keywords: ("prototype", "Internet of Things", "water quality", "aquaculture pond", "monitoring system"),
  ),
  // Daftar notasi: (notasi, keterangan, satuan). Tulis none jika tidak ada.
  notasi: (
    ($P$, [Tekanan], [Pa]),
    ($F$, [Gaya], [N]),
    ($A$, [Luas penampang], [m#super[2]]),
  ),
)

// Panduan: latar belakang, rumusan masalah dan/atau objek yang dirancang,
// tujuan, batasan rancangan, manfaat, potensi dampak, dan kerangka tugas akhir.
= Pendahuluan

Bab 1 Pendahuluan meliputi latar belakang, rumusan masalah dan/atau objek yang dirancang, tujuan, batasan rancangan, manfaat, potensi dampak fungsional/komersial, dan kerangka tugas akhir. Penjelasannya singkat, lengkap, dan dapat dimengerti oleh pembaca.

== Latar Belakang

Latar belakang tugas akhir berbentuk prototipe diawali dengan pemaparan isu atau kebutuhan nyata di dunia industri, masyarakat, atau bidang keilmuan tertentu yang belum terpenuhi. Penulis mengaitkan masalah tersebut dengan teori, teknologi, atau metodologi yang relevan, serta menunjukkan kesenjangan yang ada @penulis2024jurnal.

Penjelasan ini harus menekankan pentingnya prototipe yang dirancang, baik dari sisi akademik maupun aplikatif, serta bagaimana prototipe yang dikembangkan diharapkan menjadi solusi atau memberikan kontribusi nyata terhadap permasalahan tersebut.

== Rumusan Masalah dan/atau Objek yang Dirancang

Rumusan masalah memuat satu atau beberapa pertanyaan utama yang ingin dijawab melalui tugas akhir ini. Pertanyaan tersebut harus spesifik, terarah, dan sesuai dengan permasalahan nyata yang diidentifikasi. Setelah itu, uraikan objek yang akan dirancang, berupa sistem, aplikasi, alat, metode, atau media tertentu, meliputi karakteristik, fungsi utama, dan batasan penggunaannya secara ringkas.

== Tujuan

Tujuan harus disusun dengan jelas dan terukur, mencakup apa yang ingin dicapai melalui prototipe. Pastikan tujuan dapat ditelusuri keterkaitannya dengan rumusan masalah dan/atau objek rancangan.

== Batasan Rancangan

Batasan rancangan menjelaskan ruang lingkup prototipe agar tidak melebar dari fokus utama: fitur yang akan dibangun, teknologi atau _platform_ yang digunakan, serta aspek yang secara sengaja tidak dibahas, sesuai waktu, sumber daya, dan tujuan yang telah ditentukan.

== Manfaat

Manfaat menjelaskan nilai guna atau kontribusi prototipe bagi pihak terkait, seperti pengguna langsung, institusi, atau bidang keilmuan tertentu. Uraikan manfaat secara spesifik dan terukur: siapa yang memperoleh manfaat dan dalam bentuk apa.

== Potensi Dampak Fungsional/Komersial

Bagian ini menjelaskan manfaat jangka panjang prototipe, baik dari sisi kegunaan praktis (fungsional) maupun peluang penerapannya di industri atau pasar (komersial), termasuk potensi pengembangan menjadi produk, peluang adopsi oleh instansi atau industri, serta nilai tambah secara sosial, teknologi, maupun ekonomi.

== Kerangka Tugas Akhir

Kerangka tugas akhir menjelaskan tahapan sistematis selama pengembangan prototipe, mulai dari identifikasi masalah, pengumpulan data, analisis kebutuhan, perancangan sistem atau alat, implementasi, hingga pengujian dan evaluasi.

= Tinjauan Pustaka

Bab 2 berisi kajian terhadap teknologi atau metode terkait, termasuk penelitian terdahulu dan perbandingan hasil implementasi yang ada, serta dasar teori yang mendukung pengembangan prototipe jika dibutuhkan.

== Kajian Teknologi atau Metode Terkait

Penulis menguraikan teknologi, metode, atau pendekatan yang digunakan dalam pengembangan prototipe, misalnya _framework_, bahasa pemrograman, sensor, algoritma, atau pendekatan desain. Setiap teknologi dijelaskan secara konseptual dan aplikatif, mencakup fungsi, kelebihan, dan alasan pemilihannya @pengarang2022buku.

== Penelitian Terdahulu

Penulis melakukan analisis perbandingan beberapa hasil implementasi penelitian terdahulu dari teknologi yang digunakan beserta fitur atau metode utamanya. Setiap tabel dan/atau gambar harus disebut dalam paragraf. Contoh tabel dapat dilihat pada @tab:terdahulu.

#figure(
  table(
    columns: (auto, auto, 1fr),
    table.header([No.], [Penulis dan Tahun], [Hasil]),
    [1], [Peneliti dan Dua (2023)], [Teknologi: sensor berbiaya rendah dan IoT. \ Fitur/metode utama: pemantauan waktu nyata dengan _dashboard_.],
    [2], [Penulis dkk. (2024)], [Teknologi: mikrokontroler dan platform IoT. \ Fitur/metode utama: prediksi kondisi lingkungan 24 jam ke depan.],
  ),
  caption: [Penelitian Terdahulu],
) <tab:terdahulu>

// Panduan: opsional, hanya jika perancangan membutuhkan teori tertentu.
== Dasar Teori Pendukung (Opsional)

Jika tugas akhir membutuhkan penjelasan teori yang mendasari perancangan (misalnya teori interaksi manusia-komputer, teori UI/UX, atau teori kendali suhu), uraikan di bagian ini. Teori harus relevan dan mendukung analisis, perancangan, atau pengujian prototipe.

= Desain dan Implementasi

Bab 3 berisi konsep desain prototipe, spesifikasi teknis, tahapan pembuatan prototipe, metode implementasi (pemilihan bahan, teknik manufaktur/produksi, dan alat yang digunakan), serta rencana jadwal pembuatan prototipe.

== Konsep Desain

Jelaskan konsep dasar desain prototipe, pendekatan desain yang digunakan, serta gambaran umum fungsi dan bentuk rancangan. Konsep desain dapat ditunjukkan melalui diagram blok sistem, sketsa awal, atau model fungsional sederhana seperti @gbr:blok.

#figure(
  kotak-gambar[Ganti dengan diagram blok sistem (lihat petunjuk nomor 5 di atas)],
  caption: [Diagram blok prototipe],
) <gbr:blok>

== Spesifikasi Teknis

Spesifikasi teknis berisi uraian rinci karakteristik teknis prototipe: ukuran, bentuk, bahan utama, perangkat keras dan lunak, parameter teknis, serta konfigurasi komponen.

#figure(
  table(
    columns: (auto, 1fr),
    table.header([Komponen], [Spesifikasi]),
    [Mikrokontroler], [Contoh: ESP32, 240 MHz, Wi-Fi],
    [Sensor], [Contoh: sensor pH dan suhu air],
    [Catu daya], [Contoh: adaptor 5 V 2 A],
  ),
  caption: [Spesifikasi Teknis Prototipe],
)

== Tahapan Pembuatan Prototipe

Uraikan langkah pembuatan prototipe secara berurutan, mulai dari persiapan alat dan bahan, desain awal, perakitan atau pemrograman, hingga uji coba awal.

#figure(
  diagram-alir(
    [Mulai],
    [Persiapan alat dan bahan],
    [Desain awal],
    [Perakitan dan pemrograman],
    [Uji coba awal],
    [Selesai],
  ),
  caption: [Tahapan pembuatan prototipe],
)

== Metode Implementasi

Metode implementasi menjelaskan bagaimana prototipe diwujudkan dari desain menjadi bentuk fisik atau digital: pemilihan bahan dan alasannya, teknik manufaktur atau produksi (misalnya _3D printing_, pemotongan laser, atau perakitan elektronik), alat yang digunakan, serta prosedur integrasi komponen.

== Jadwal Pembuatan Prototipe

Rencana jadwal mencakup studi literatur, perancangan, implementasi, pengujian awal, hingga dokumentasi, disesuaikan dengan tahapan pembuatan prototipe.

#figure(
  table(
    columns: (1fr, ..range(6).map(_ => 0.9cm)),
    align: (left, ..range(6).map(_ => center)),
    table.header([Kegiatan], [1], [2], [3], [4], [5], [6]),
    ..(
      ("Studi literatur", (1,)),
      ("Perancangan", (1, 2)),
      ("Implementasi", (2, 3, 4)),
      ("Pengujian awal", (4, 5)),
      ("Dokumentasi", (5, 6)),
    ).map(((kegiatan, bulan)) => (
      [#kegiatan],
      ..range(1, 7).map(b => table.cell(fill: if b in bulan { luma(200) } else { none })[]),
    )).flatten(),
  ),
  caption: [Jadwal Pembuatan Prototipe (Bulan ke-)],
)

= Pengujian dan Evaluasi

Bab 4 berisi metode pengujian, parameter pengujian, hasil pengujian, serta evaluasi prototipe.

== Metode Pengujian

Jelaskan pendekatan pengujian yang dilakukan, apakah bersifat fungsional, performa, atau validasi pengguna, termasuk alat ukur atau perangkat lunak pendukung serta skenario pengujian yang disimulasikan.

== Parameter Pengujian

Jelaskan parameter yang diuji untuk mengukur kinerja prototipe, seperti akurasi, kecepatan respons, konsumsi daya, ketahanan, atau kemudahan penggunaan, beserta alasan pemilihannya.

== Hasil Pengujian

Sajikan hasil pengujian dalam bentuk tabel, grafik, atau narasi, lalu berikan interpretasi: apakah target telah terpenuhi atau masih terdapat kekurangan, serta penyebabnya. Setiap tabel dan gambar harus disebut dalam paragraf, misalnya @gbr:hasil.

Setiap persamaan diberi nomor yang diawali nomor bab, notasinya dicantumkan pada Daftar Notasi, dan persamaan disebut dalam paragraf, misalnya @eq:tekanan.

$ P = F / A $ <eq:tekanan>

#figure(
  kotak-gambar[Grafik hasil pengujian],
  caption: [Contoh grafik hasil pengujian prototipe @peneliti2023prosiding],
) <gbr:hasil>

== Evaluasi Prototipe

Bandingkan hasil pengujian dengan spesifikasi yang telah ditetapkan. Nilai kelebihan dan kekurangan prototipe dari aspek fungsional maupun teknis, identifikasi kendala selama implementasi dan pengujian, lalu berikan rekomendasi penyempurnaan.

= Penutup

== Kesimpulan

Kesimpulan disusun berdasarkan analisis hasil pengujian dan evaluasi prototipe: sejauh mana tujuan tugas akhir tercapai, keberhasilan prototipe memenuhi spesifikasi teknis dan kebutuhan pengguna, serta temuan utama. Kesimpulan dapat berupa paragraf atau penomoran.

== Rekomendasi

Rekomendasi berisi saran pengembangan lanjutan, misalnya penyempurnaan desain, pemilihan material yang lebih kuat atau efisien, penerapan skala produksi, integrasi dengan sistem yang lebih luas, atau pengujian dengan parameter tambahan.

// Panduan: daftar pustaka dikelola dengan Zotero/Mendeley, gaya Harvard, dan
// setiap pustaka harus dikutip dalam teks, tabel, atau gambar.
#judul-bagian[Daftar Pustaka]
#bibliography("pustaka.bib", style: "harvard-ta-itk.csl", title: none)

// Panduan: data pendukung yang tidak dicantumkan di isi, misalnya tabulasi
// data, metode perhitungan, atau data sekunder. Tambah atau hapus seperlunya.
#lampiran[Skema Rangkaian]
Isi lampiran A.

#lampiran[Kode Program]
Isi lampiran B.
