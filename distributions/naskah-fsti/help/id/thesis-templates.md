## Template Tugas Akhir ITK

Galeri template berisi tiga jenis Tugas Akhir (TA) sesuai Template Laporan TA ITK 2025: **Skripsi**, **Proyek**, dan **Prototipe**. Formatnya A4, margin kiri 4 cm serta atas, kanan, dan bawah 3 cm, huruf 12 pt dengan spasi 1,5, judul bab 14 pt tebal, dan sitasi gaya Harvard.

Buka **Galeri template**, pilih kategori **Tugas Akhir**, lalu buat proyek dari jenis TA Anda. Proyek baru tetap privat sampai Anda membagikannya ke pembimbing.

## Mengisi data

Semua data ada di bagian atas `main.typ`: judul (Indonesia dan Inggris), nama, NIM, program studi, jurusan, fakultas, gelar, pembimbing, penguji, tanggal, dan biodata. Sampul, halaman pernyataan, lembar persetujuan atau pengesahan, halaman abstrak, dan punggung buku diisi otomatis dari data itu.

Isi bawaan setiap bab berisi panduan dari template resmi TA ITK. Ganti dengan tulisan Anda. Komentar yang diawali `// Panduan` tidak ikut tercetak.

## Tahap proposal atau laporan

Ubah `tahap` di `main.typ` sesuai kebutuhan:

- `"proposal"`: sampul bertulisan PROPOSAL dan memuat lembar persetujuan dosen pembimbing.
- `"revisi-proposal"`: lembar persetujuan ditandatangani pembimbing dan dua penguji.
- `"laporan"`: sampul bertulisan LAPORAN dan memuat lembar pengesahan tim penguji.

Bagian yang hanya untuk proposal, misalnya Rencana Jadwal, dibungkus `#khusus-proposal[...]` sehingga hilang sendiri pada laporan.

## Sampul dan cetak

PDF diawali sampul depan dan halaman judul dalam dengan latar resmi ITK. Bila `sampul-cetak: true`, PDF diakhiri sampul belakang (biodata dan pas foto 4×6) serta punggung buku untuk percetakan. Untuk menampilkan pas foto, unggah fotonya ke proyek lalu isi `foto: "pas-foto.jpg"` pada biodata.

Bila laporan dicetak bolak-balik, ubah `bolak-balik: true`: setiap bagian dimulai di halaman kanan dan margin 4 cm selalu berada di sisi jilid.

## Gambar, tabel, dan persamaan

Nomor gambar, tabel, dan persamaan mengikuti bab (Gambar 2.1, Tabel 3.2, (4.1)) dan tercantum otomatis di Daftar Gambar dan Daftar Tabel. Judul tabel berada di atas tabel, dan judul gambar di bawah gambar. Unggah gambar ke proyek, lalu ganti `kotak-gambar[...]` dengan `image("nama-berkas.png", width: 80%)`. Rujuk dengan label, misalnya `@gbr:alur`.

## Daftar pustaka

Tulis pustaka di `pustaka.bib`, misalnya hasil ekspor BibTeX dari Zotero atau Mendeley, lalu kutip dengan `@kunci`. Gaya Harvard dari `harvard-ta-itk.csl` menulis sitasi seperti (Penulis, 2024) dan menyingkat tiga penulis atau lebih menjadi (Penulis dkk., 2024). Daftar pustaka disusun menurut abjad dan hanya memuat pustaka yang dikutip. Proyek juga bisa ditautkan ke Zotero lewat **Pengaturan → Zotero**.

## Huruf

Isi laporan memakai Liberation Serif, sedangkan sampul memakai Liberation Sans. Ukuran dan lebar keduanya sama dengan Times New Roman dan Arial, tetapi berlisensi bebas, sehingga tata letaknya sama dengan template Word resmi.
