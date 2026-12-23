## Template penelitian dan pengabdian LPPM ITK

Galeri template berisi enam dokumen sesuai format LPPM ITK 2026:

- Kategori **Penelitian**: Proposal penelitian, Laporan kemajuan penelitian, dan Laporan akhir penelitian.
- Kategori **Pengabdian Masyarakat**: Proposal, Laporan kemajuan, dan Laporan akhir pengabdian kepada masyarakat (PkM).

Format yang dipakai: A4, margin 2,54 cm, huruf 12 pt dengan spasi 1,15, dan sitasi gaya Vancouver. Laporan penelitian dijilid dengan sampul biru, laporan PkM dengan sampul hijau.

Buka **Galeri template**, pilih kategorinya, lalu buat proyek dari template yang sesuai. Proyek baru tetap privat sampai Anda membagikannya.

## Mengisi data

Semua data sampul dan halaman pengesahan ada di bagian atas `main.typ`: judul, skema, nomor SDGs, tim, identitas ketua, mitra, biaya, dan penanda tangan. Penelitian juga mengisi tema dan topik riset. Sampul, halaman pengesahan, dan kotak SDGs berwarna dibuat otomatis dari data itu.

Halaman pengesahan proposal penelitian punya tiga varian: 4 Fokus Riset Unggulan (isi `fokus-riset`, penanda tangan Kepala Pusat Riset), Fokus Riset Pendukung dan Riset Kebijakan Strategis (penanda tangan Dekan), serta penelitian dalam sebuah unit (penanda tangan Kepala Unit). Petunjuknya ada di komentar `main.typ`.

Komentar yang diawali `// Panduan` memuat ketentuan LPPM untuk setiap bab, termasuk batas jumlah kata. Komentar tidak ikut tercetak, jadi Anda tidak perlu menghapusnya.

Seluruh isi bawaan adalah contoh. Ganti nama, NIP, nomor surat, dan isi bab dengan data Anda. Nama pejabat (Kepala LPPM, PPK, Bendahara) juga sengaja dikosongkan; isi sesuai pejabat yang menjabat.

## Anggaran dihitung otomatis

Pada justifikasi anggaran, ringkasan anggaran, rekap penggunaan anggaran, SPTB, dan form revisi anggaran, Anda cukup menulis rinciannya. Jumlah, subtotal, persentase, dan total dihitung sendiri.

- Baris biasa: `("Uraian", banyak, "satuan", harga satuan)`.
- Honorarium dan upah tim: `("Tim", orang, minggu/bulan, bulan kerja, jam/minggu, tarif/jam)`. Tabelnya otomatis berganti ke kolom tim.
- SPTB: `("Uraian", jumlah)` per komponen. Muncul peringatan merah bila jumlahnya melebihi nilai kontrak.

Komponen dan batasnya mengikuti jenis kegiatan. Peringatan merah muncul bila suatu komponen keluar dari batasnya.

- Penelitian: bahan habis pakai, pengumpulan data, analisis data, sewa peralatan, biaya luaran (maksimal 30%), dan honorarium tim peneliti (maksimal 25%).
- Pengabdian: upah dan jasa (maksimal 10%), teknologi dan inovasi (50%–90%), pelatihan (maksimal 20%), perjalanan (maksimal 15%), dan luaran (maksimal 15%).

## Lampiran siap pakai

Template sudah menyertakan susunan tim, biodata ketua dan anggota (tabel A–J), surat pernyataan ketua, surat kesediaan mitra, daftar mahasiswa, log book, SPTB, rekap anggaran, dan form revisi anggaran. Laporan akhir PkM juga berisi berita acara serah terima, form identifikasi TTG, dan kuesioner mitra. Surat perintah bayar dan kuitansi ITK diunduh dari s.itk.ac.id/spj2026, lalu tempel hasil pindaiannya.

## Daftar pustaka

Tulis pustaka di `pustaka.bib`, misalnya hasil ekspor BibTeX dari Zotero atau Mendeley, lalu kutip dengan `@kunci`. Penomoran dan format Vancouver diatur oleh `vancouver.csl`, dan hanya pustaka yang dikutip yang tercantum.

## Huruf

Template memakai Liberation Serif. Ukuran dan lebar hurufnya sama dengan Times New Roman, tetapi berlisensi bebas, sehingga tata letak halaman sama dengan dokumen Word dari LPPM.

## Lampiran berkas

Unggah foto, tangkapan layar bukti luaran, atau PDF surat yang sudah ditandatangani ke proyek, lalu sisipkan dengan `#image("nama-berkas.png")`.

## Zotero

Hubungkan akun Zotero di **Profil → Zotero**: buat API key di zotero.org dengan akses baca ke pustaka Anda (dan grup, bila dipakai), lalu tempel di sana. Key disimpan terenkripsi di server dan tidak pernah ditampilkan lagi.

Di proyek, buka **Pengaturan → Zotero**, pilih pustaka dan (bila perlu) koleksi, tentukan nama file `.bib`, lalu klik **Tautkan dan tarik dari Zotero**. Setelah menambah rujukan di Zotero, klik **Sinkronkan**. File itu ditulis ulang setiap sinkronisasi, jadi ubah rujukan di Zotero, bukan di file. Untuk tim, pakai grup Zotero: semua anggota proyek yang punya akses tulis dan ikut grup itu bisa menyinkronkan. Pustaka pribadi hanya bisa disinkronkan pemiliknya.
