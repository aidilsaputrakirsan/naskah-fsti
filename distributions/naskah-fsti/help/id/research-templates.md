## Template penelitian LPPM ITK

Galeri template berisi tiga dokumen penelitian sesuai format LPPM ITK: **Proposal penelitian**, **Laporan kemajuan penelitian**, dan **Laporan akhir penelitian**. Format yang dipakai: A4, margin 2,54 cm, huruf 12 pt dengan spasi 1,15, dan sitasi gaya Vancouver.

Buka **Galeri template**, pilih kategori **Penelitian**, lalu buat proyek dari template yang sesuai. Proyek baru tetap privat sampai Anda membagikannya.

## Mengisi data

Semua data sampul dan halaman pengesahan ada di bagian atas `main.typ`: judul, skema, tema, topik, nomor SDGs (maksimal tiga), tim peneliti, identitas ketua, biaya, dan penanda tangan. Sampul, halaman pengesahan, dan kotak SDGs berwarna dibuat otomatis dari data itu.

Komentar yang diawali `// Panduan` memuat ketentuan LPPM untuk setiap bab. Komentar tidak ikut tercetak, jadi Anda tidak perlu menghapusnya.

Seluruh isi bawaan adalah contoh. Ganti nama, NIP, nomor surat, dan isi bab dengan data Anda.

## Anggaran dihitung otomatis

Pada justifikasi anggaran, rekap penggunaan anggaran, SPTB, dan form revisi anggaran, Anda cukup menulis uraian, banyak, satuan, dan harga satuan. Jumlah, subtotal, dan total dihitung sendiri. Proposal menampilkan peringatan merah bila biaya luaran melebihi 30% dari total anggaran.

## Daftar pustaka

Tulis pustaka di `pustaka.bib`, misalnya hasil ekspor BibTeX dari Zotero atau Mendeley, lalu kutip dengan `@kunci`. Penomoran dan format Vancouver diatur oleh `vancouver.csl`, dan hanya pustaka yang dikutip yang tercantum.

## Huruf

Template memakai Liberation Serif. Ukuran dan lebar hurufnya sama dengan Times New Roman, tetapi berlisensi bebas, sehingga tata letak halaman sama dengan dokumen Word dari LPPM.

## Lampiran berkas

Unggah foto, tangkapan layar bukti luaran, atau PDF surat yang sudah ditandatangani ke proyek, lalu sisipkan dengan `#image("nama-berkas.png")`.

## Zotero

Hubungkan akun Zotero di **Profil → Zotero**: buat API key di zotero.org dengan akses baca ke pustaka Anda (dan grup, bila dipakai), lalu tempel di sana. Key disimpan terenkripsi di server dan tidak pernah ditampilkan lagi.

Di proyek, buka **Pengaturan → Zotero**, pilih pustaka dan (bila perlu) koleksi, tentukan nama file `.bib`, lalu klik **Tautkan dan tarik dari Zotero**. Setelah menambah rujukan di Zotero, klik **Sinkronkan**. File itu ditulis ulang setiap sinkronisasi, jadi ubah rujukan di Zotero, bukan di file. Untuk tim, pakai grup Zotero: semua anggota proyek yang punya akses tulis dan ikut grup itu bisa menyinkronkan. Pustaka pribadi hanya bisa disinkronkan pemiliknya.
