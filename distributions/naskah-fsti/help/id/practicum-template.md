## Modul praktikum ITK

Template **Modul praktikum (ITK)** mengikuti Template Modul Praktikum ITK (Rev.1): A4, margin kiri dan atas 3 cm serta kanan dan bawah 2,5 cm, huruf 12 pt dengan spasi 1,5, dan judul halaman 16 pt tebal.

Buka **Galeri template**, pilih kategori **Pembelajaran**, lalu buat proyek dari **Modul praktikum (ITK)**. Isi bawaannya adalah contoh praktikum jaringan komputer dengan data contoh.

## Mengisi identitas

Identitas ada di bagian atas `main.typ`: kode dan nama mata kuliah, semester, tahun ajar, dosen penyusun, dosen pereview, koordinator program studi, program studi, jurusan, fakultas, dan tanggal pengesahan. Sampul dan lembar pengesahan diisi otomatis dari data itu. Sampul memakai logo ITK terbaru.

`warna-fakultas` mengisi batang di sisi kiri sampul. Bawaannya biru FSTI (`#364ccb`). Untuk fakultas lain pakai hijau FPB `rgb("#43972a")` atau merah FRTI `rgb("#c43227")`.

## Urutan isi

PDF tersusun seperti template resmi: sampul, lembar pengesahan, poster K3 laboratorium satu halaman penuh, Pendahuluan, Tata Tertib Praktikum, lalu modul-modul.

- `= Pendahuluan` dan `= Tata Tertib Praktikum` membuat judul halaman baru.
- `#modul[Nama Praktikum]` membuka modul baru di halaman baru dengan nomor MODUL 1, MODUL 2, dan seterusnya.
- `== Judul` membuat subjudul, misalnya Tujuan Praktikum, Dasar Teori, Alat dan Bahan, Prosedur Praktikum, Tugas Modul, dan Lampiran Modul.

## Kotak panduan

Kotak kuning `#panduan[...]` berisi petunjuk dari template resmi. Setelah selesai menulis, ubah `panduan: false` agar semua kotak hilang sekaligus dari PDF.

## Alat, bahan, gambar, dan rumus

Tulis alat dengan `#tabel-alat(...)` dan bahan dengan `#tabel-bahan(...)`. Setiap baris berisi `([nama dan spesifikasi], [jumlah], [satuan])`; nomor urut terisi otomatis.

Nomor gambar, tabel, dan persamaan mengikuti modul (Gambar 1.1, Tabel 2.1, (1.1)). Unggah gambar ke proyek, lalu ganti `kotak-gambar[...]` dengan `image("nama-berkas.png", width: 70%)`.

## Poster K3 dan referensi

Poster K3 dari UPA Laboratorium Terpadu ada di `aset/poster-k3-lab-terpadu.jpg`. Bila UPA menerbitkan versi terbaru, unggah berkasnya dan ganti nama berkas pada `poster-k3`.

Referensi diambil dari `pustaka.bib`, misalnya hasil ekspor BibTeX dari Zotero atau Mendeley. Semua entri di berkas itu tercantum di bagian Referensi, dan dapat dikutip di dalam modul dengan `@kunci`.

## Opsi tambahan

`daftar-isi: true` menambahkan daftar isi setelah poster K3, dan `nomor-halaman: true` menambahkan nomor halaman. Keduanya tidak ada di template resmi, sehingga nonaktif secara bawaan.
