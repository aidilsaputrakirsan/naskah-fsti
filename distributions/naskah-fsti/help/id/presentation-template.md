## Presentasi Naskah FSTI

Template **Presentasi Naskah FSTI** menghasilkan slide 16:9 dengan gaya khas Naskah FSTI: warna hijau Naskah, garis margin bernomor di kiri, dan bilah kemajuan tipis di kaki slide supaya audiens tahu posisi presentasi. Template ini tidak memakai paket eksternal, sehingga tetap bisa dikompilasi tanpa internet.

Buka **Galeri template**, pilih kategori **Presentasi**, lalu buat proyek dari **Presentasi Naskah FSTI**. Contoh isinya adalah seminar hasil penelitian dengan data contoh.

## Satu kesimpulan per slide

Template ini mengikuti metode *assertion-evidence*: judul slide berupa satu kalimat kesimpulan, dan isi slide adalah buktinya.

- Tulis judul sebagai kalimat, misalnya "Area parkir mencatat PM2.5 dua kali lipat ruang kelas", bukan sekadar "Hasil". Usahakan maksimal dua baris.
- Pakai grafik, angka, gambar, atau alur sebagai bukti. Batasi daftar poin 2–4 butir.
- Ulangi pesan utama di slide penutup.

## Mengisi identitas

Data penyaji ada di `#show: presentasi.with(...)` di bagian atas `main.typ`: judul, subjudul, penyaji, afiliasi, acara, tanggal, judul singkat untuk kaki slide, dan logo. Slide judul dibuat otomatis dari data itu. Ganti warna seluruh slide dengan `warna: rgb("#0582e1")`.

## Komponen slide

- `#slide[Judul][isi]`: slide isi. Tambahkan `rata: top` bila isinya panjang.
- `#bagian[Judul][ringkasan]`: slide pembatas bagian berlatar hijau tua.
- `#agenda()`: daftar bagian yang terisi otomatis.
- `#kolom(rasio: (1fr, 1fr))[kiri][kanan]`: dua kolom atau lebih.
- `#angka-kunci(("48", [label], [catatan]), ...)`: angka besar untuk 2–4 temuan.
- `#grafik-batang(satuan: "µg/m³", sorot: 0, ("Label", 48), ...)`: grafik batang horizontal; batang `sorot` diberi warna utama.
- `#alur(("Langkah", [penjelasan]), ...)`: proses 3–5 langkah.
- `#kutipan[...]`: pertanyaan penelitian atau kutipan yang ditonjolkan.
- `#kotak-visual[...]`: tempat gambar sementara. Unggah gambar, lalu ganti dengan `image("foto.jpg", width: 100%)`.
- `#sorot[...]`: penekanan berwarna di dalam kalimat.
- `#sumber[...]`: keterangan sumber kecil di bawah slide.
- `#slide-pustaka("pustaka.bib")` dan `#penutup[pesan]`: daftar pustaka dan slide penutup.

## Menyajikan

Unduh PDF, lalu buka dalam mode layar penuh di pembaca PDF. Setiap slide judul juga menjadi penanda (*bookmark*) di PDF sehingga mudah melompat antarbagian saat sesi tanya jawab.
