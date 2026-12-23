// =====================================================================
// MODUL PRAKTIKUM: format Template Modul Praktikum ITK (Rev.1), A4
//
// Cara pakai:
// 1. Isi identitas mata kuliah, penyusun, dan pengesahan di bawah.
//    `warna-fakultas` mengisi batang di sisi kiri sampul.
// 2. Kotak kuning #panduan[...] berisi petunjuk dari template resmi.
//    Setelah selesai menulis, ubah `panduan: false` agar semuanya hilang.
// 3. Setiap modul diawali #modul[Nama Praktikum] (otomatis halaman baru dan
//    bernomor MODUL 1, MODUL 2, ...). Subjudul memakai `== Judul`.
// 4. Alat dan bahan: #tabel-alat(...) dan #tabel-bahan(...), tiap baris
//    berisi ([Nama dan spesifikasi], [jumlah], [satuan]).
// 5. Gambar: unggah berkas, lalu ganti kotak-gambar[...] dengan
//    image("nama-berkas.png", width: 70%).
// 6. Referensi diambil dari pustaka.bib (ekspor BibTeX Zotero/Mendeley).
//
// Isi di bawah adalah CONTOH (dummy). Ganti dengan materi praktikum Anda.
// =====================================================================

#import "modul-itk.typ": *

#show: modul-praktikum.with(
  kode-mk: "IF0000",
  mata-kuliah: "Jaringan Komputer",
  semester: "Gasal",
  tahun-ajar: "2025/2026",
  penyusun: (
    "Nama Dosen Penyusun 1, S.Kom., M.Kom.",
    "Nama Dosen Penyusun 2, S.T., M.T.",
  ),
  pereview: "Nama Dosen Pereview, S.Kom., M.Kom.",
  koordinator: "Nama Koordinator Program Studi, S.Kom., M.Kom.",
  prodi: "Informatika",
  jurusan: "Matematika dan Teknologi Informasi",
  fakultas: "Sains dan Teknologi Informasi",
  tanggal-sah: "1 Agustus 2025",
  // Warna fakultas untuk batang di sisi kiri sampul:
  // FSTI #364ccb, FPB #43972a, FRTI #c43227.
  warna-fakultas: rgb("#364ccb"),
  // Poster K3 dari UPA Laboratorium Terpadu (wajib, satu halaman penuh).
  // Ganti berkasnya bila UPA menerbitkan versi terbaru.
  poster-k3: image("aset/poster-k3-lab-terpadu.jpg"),
  panduan: true,
  // Opsional, tidak ada di template resmi: daftar isi dan nomor halaman.
  daftar-isi: false,
  nomor-halaman: false,
)

// =====================================================================
= Pendahuluan

== Target Capaian Pembelajaran Mata Kuliah Terkait :

#panduan[- Bagian "Target CPMK Terkait" memuat daftar CPMK yang dibebankan pada praktikum ini.]

+ CPMK-1: Mahasiswa mampu menjelaskan konsep pengalamatan dan pengkabelan jaringan lokal.
+ CPMK-2: Mahasiswa mampu mengonfigurasi dan menguji jaringan lokal sederhana.
+ CPMK-3: Mahasiswa mampu menganalisis lalu lintas jaringan menggunakan perangkat lunak penganalisis paket.

== Deskripsi Praktikum

#panduan[- Bagian Deskripsi Praktikum memuat ringkasan mengenai apa isi praktikumnya, mengapa penting, dan kegiatan apa saja yang dilakukan.]

Praktikum Jaringan Komputer melatih mahasiswa membangun jaringan lokal dari tingkat fisik sampai aplikasi. Mahasiswa membuat kabel jaringan, mengatur alamat IP, menguji konektivitas, dan mengamati paket data yang melintas di jaringan. Keterampilan ini menjadi dasar untuk mata kuliah lanjutan seperti keamanan jaringan dan komputasi awan.

== Durasi dan Kepesertaan

#panduan[
  - Durasi merupakan total jam kegiatan praktikum sesuai RPS, mencakup persiapan, pelaksanaan, dan penyusunan laporan oleh setiap mahasiswa/kelompok.
  - Kepesertaan untuk kegiatan individu dapat ditulis 1 mahasiswa per kelompok.
]

#durasi-kepesertaan(durasi: "6", kepesertaan: "3")

== Ketentuan Laporan dan Penilaian

#panduan[- Bagian ini memuat ketentuan penyusunan laporan dan penilaian. Struktur laporan dapat ditulis di sini atau dilampirkan sesuai kebijakan penyusun.]

Laporan disusun per kelompok untuk setiap modul dan dikumpulkan paling lambat satu minggu setelah praktikum. Laporan memuat pendahuluan, hasil pengamatan, pembahasan, kesimpulan, dan lampiran lembar data. Komponen penilaian:

#figure(
  table(
    columns: (1fr, 3cm),
    align: (left, center),
    table.header([*Komponen*], [*Bobot*]),
    [Tes awal (pretest)], [15%],
    [Keaktifan dan keterampilan selama praktikum], [35%],
    [Laporan praktikum], [50%],
  ),
  caption: [Komponen penilaian praktikum],
)

== Referensi

#panduan[- Bagian ini memuat referensi yang digunakan untuk belajar mengenai kegiatan praktikumnya.]

#bibliography("pustaka.bib", title: none, full: true, style: "apa")

// =====================================================================
= Tata Tertib Praktikum

#panduan[- Bagian ini memuat Tata Tertib Praktikum.]

+ Praktikan hadir 10 menit sebelum praktikum dimulai.
+ Praktikan wajib mengikuti tes awal sebelum praktikum.
+ Praktikan mengenakan pakaian rapi, sopan, dan bersepatu tertutup.
+ Tas dan barang pribadi diletakkan di tempat yang disediakan.
+ Dilarang makan dan minum di dalam laboratorium.
+ Gunakan alat sesuai petunjuk asisten dan instruksi kerja alat.
+ Laporkan kerusakan alat kepada asisten atau laboran saat itu juga.
+ Kerusakan alat karena kelalaian menjadi tanggung jawab praktikan.
+ Matikan dan rapikan kembali alat setelah praktikum selesai.
+ Praktikan yang tidak hadir tanpa keterangan tidak dapat mengikuti praktikum susulan.

// =====================================================================
#modul[Pengkabelan dan Pengalamatan IP pada Jaringan Lokal]

== Tujuan Praktikum

Setelah melakukan praktikum pada modul ini, mahasiswa diharapkan dapat:

+ membuat kabel UTP _straight-through_ sesuai standar TIA/EIA-568B;
+ mengonfigurasi alamat IPv4 statis pada beberapa komputer;
+ menguji konektivitas jaringan dengan perintah `ping` dan menafsirkan hasilnya.

== Dasar Teori

#panduan[- Bagian ini memuat ringkasan teori yang berhubungan langsung dengan praktikum ini. Jelaskan dengan jelas agar mudah dipahami. Dasar teori dapat menggunakan sub-judul, gambar, tabel, rumus, dan bentuk lain yang memudahkan penjelasan.]

=== Kabel UTP

Kabel _Unshielded Twisted Pair_ (UTP) terdiri atas empat pasang kawat yang dipilin. Urutan warna kabel pada konektor RJ45 mengikuti standar TIA/EIA-568B seperti pada @tbl:urutan. Kabel _straight-through_ memakai urutan yang sama di kedua ujung dan dipakai untuk menghubungkan komputer ke _switch_.

#figure(
  table(
    columns: (2cm, 1fr, 2cm, 1fr),
    table.header([*Pin*], [*Warna*], [*Pin*], [*Warna*]),
    [1], [Putih-oranye], [5], [Putih-biru],
    [2], [Oranye], [6], [Hijau],
    [3], [Putih-hijau], [7], [Putih-cokelat],
    [4], [Biru], [8], [Cokelat],
  ),
  caption: [Urutan warna kabel standar TIA/EIA-568B],
) <tbl:urutan>

=== Pengalamatan IPv4

Setiap perangkat dalam jaringan membutuhkan alamat IP yang unik. Panjang _prefix_ $n$ menentukan banyaknya alamat yang dapat dipakai perangkat dalam satu jaringan, seperti pada @eq:host.

$ H = 2^(32 - n) - 2 $ <eq:host>

Sebagai contoh, jaringan dengan _prefix_ /24 menyediakan $2^8 - 2 = 254$ alamat perangkat. Topologi yang dibangun pada praktikum ini ditunjukkan pada @gbr:topologi.

#figure(
  kotak-gambar[Gambar topologi: 4 komputer terhubung ke 1 _switch_],
  caption: [Topologi jaringan lokal praktikum],
) <gbr:topologi>

== Alat dan Bahan

#panduan[
  - Alat adalah segala sesuatu yang dipakai untuk mengoperasikan atau melaksanakan praktikum. Biasanya bisa dipakai berulang. Contoh alat dan spesifikasi: Neraca Analitik 200 g ketelitian 10#super[-4] g; Mikroskop Optik Metalurgi 50x--100x; Oven Laboratorium 10 L 1000 °C.
  - Bahan adalah segala sesuatu yang dihabiskan atau diubah dalam proses praktikum. Biasanya bersifat sekali pakai. Contoh bahan dan spesifikasi: Baja Karbon (AISI 1045) silinder Ø10 mm × 100 mm; Larutan Asam Klorida (HCl) 1 M 37%.
]

#tabel-alat(
  ([Komputer dengan kartu jaringan Ethernet 1 Gbps], [4], [unit]),
  ([_Switch_ 8 port 10/100/1000 Mbps], [1], [unit]),
  ([_Crimping tool_ RJ45], [2], [buah]),
  ([_LAN tester_ RJ45], [1], [buah]),
)

#tabel-bahan(
  ([Kabel UTP Cat6], [10], [meter]),
  ([Konektor RJ45 Cat6], [8], [buah]),
)

== Prosedur Praktikum

#panduan[
  - Bagian ini memuat prosedur praktikum secara ringkas dan sistematis. Minimal memuat:
    + Tahap persiapan alat, bahan, dan penggunaan APD.
    + Langkah-langkah inti pelaksanaan praktikum.
    + Cara pencatatan dan pengolahan data.
    + Tahap penutupan, termasuk pembersihan alat dan penanganan limbah.
]

*Persiapan*
+ Periksa kelengkapan alat dan bahan sesuai tabel di atas.
+ Pastikan komputer dan _switch_ dalam keadaan mati sebelum kabel dipasang.

*Pelaksanaan*
+ Kupas selubung kabel UTP sepanjang ±2 cm, lalu susun kawat sesuai @tbl:urutan.
+ Masukkan kawat ke konektor RJ45 dan jepit dengan _crimping tool_.
+ Uji kabel dengan _LAN tester_; kedelapan lampu harus menyala berurutan.
+ Hubungkan setiap komputer ke _switch_, lalu atur alamat IP 192.168.10.11 sampai 192.168.10.14 dengan _prefix_ /24.
+ Jalankan perintah berikut dari setiap komputer ke komputer lain:

```
ping 192.168.10.12 -n 4
```

*Pencatatan data*
+ Catat alamat IP, hasil uji kabel, dan waktu tanggapan `ping` pada lembar data di Lampiran Modul.

*Penutupan*
+ Kembalikan pengaturan IP ke semula, matikan perangkat, dan rapikan kabel.
+ Buang potongan kabel dan konektor rusak ke wadah limbah elektronik.

== Tugas Modul

#panduan[- Bagian ini memuat tugas yang harus dikerjakan oleh praktikan.]

+ Hitung banyaknya alamat perangkat untuk _prefix_ /26 dan /28 menggunakan @eq:host.
+ Jelaskan perbedaan kabel _straight-through_ dan _cross-over_ serta kegunaannya masing-masing.
+ Bandingkan waktu tanggapan `ping` antarkomputer yang Anda catat, lalu jelaskan penyebab perbedaannya.

#pagebreak()
== Lampiran Modul

#panduan[
  - Bagian ini memuat lampiran berisi dokumen pendukung yang membantu mahasiswa dalam memahami, melaksanakan, dan melaporkan praktikum. Lampiran dapat disusun pada halaman baru. Lampiran dapat berisi:
    - struktur minimal modul praktikum;
    - format laporan praktikum;
    - tabel data atau lembar kerja kosong;
    - contoh perhitungan atau rumus pendukung;
    - instruksi Keselamatan dan Kesehatan Kerja (K3);
    - referensi atau daftar pustaka, dan lain-lain.
]

*Lembar Data Modul 1*

#table(
  columns: (2.6cm, 1fr, 1fr, 1fr),
  align: center + horizon,
  inset: (y: 8pt),
  table.header([*Komputer*], [*Alamat IP*], [*Hasil uji kabel*], [*Rata-rata `ping` (ms)*]),
  [PC-1], [], [], [],
  [PC-2], [], [], [],
  [PC-3], [], [], [],
  [PC-4], [], [], [],
)

// =====================================================================
#modul[Analisis Lalu Lintas Jaringan dengan Penganalisis Paket]

== Tujuan Praktikum

Setelah melakukan praktikum pada modul ini, mahasiswa diharapkan dapat:

+ menangkap paket data pada antarmuka jaringan;
+ memfilter paket berdasarkan protokol dan alamat;
+ menjelaskan urutan _three-way handshake_ pada protokol TCP.

== Dasar Teori

Penganalisis paket merekam setiap paket yang melewati antarmuka jaringan dan menampilkan isi tiap lapisan protokolnya. Koneksi TCP selalu diawali tiga paket: SYN, SYN-ACK, dan ACK. Urutan ini dapat diamati langsung dari hasil tangkapan paket @pengarang2022jaringan.

== Alat dan Bahan

#tabel-alat(
  ([Komputer dengan perangkat lunak penganalisis paket], [4], [unit]),
  ([_Switch_ 8 port 10/100/1000 Mbps], [1], [unit]),
)

#tabel-bahan(
  ([--- (tidak ada bahan habis pakai)], [---], [---]),
)

== Prosedur Praktikum

+ Jalankan penganalisis paket dan pilih antarmuka Ethernet.
+ Mulai perekaman, lalu buka sebuah halaman web dari peramban.
+ Hentikan perekaman dan terapkan filter `tcp.flags.syn == 1`.
+ Catat nomor urut dan waktu tiga paket pertama koneksi TCP.

== Tugas Modul

+ Gambarkan diagram urutan _three-way handshake_ dari hasil tangkapan Anda.
+ Jelaskan fungsi bendera SYN dan ACK pada setiap paket.
