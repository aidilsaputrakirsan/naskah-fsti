## Mengedit sumber

Pilih berkas teks di **Berkas** lalu edit di panel tengah. Editor menyediakan penyorotan sintaks Typst, undo/redo, pencarian, dan pintasan standar sistem operasi.

Perubahan dari kolaborator digabungkan ke dokumen yang sedang aktif. Indikator kehadiran menunjukkan siapa yang sedang terhubung.

## Toolbar format

Di atas editor berkas LaTeX dan Typst ada toolbar format: urungkan/ulangi, gaya judul, **tebal** (Ctrl/⌘+B), *miring* (Ctrl/⌘+I), rumus dalam baris dan rumus terpisah, simbol, tautan, rujukan silang, sitasi, komentar di baris kursor, gambar, tabel, daftar berbutir/bernomor, dan cari-ganti. Toolbar hanya menulis kode sumber biasa, jadi hasilnya sama seperti mengetik sendiri dan bisa diurungkan.

- **Gaya judul** mengikuti baris kursor. Di LaTeX tersedia Bab (hanya untuk kelas `report`/`book`), Bagian, Subbagian, Sub-subbagian, dan Paragraf berjudul; di Typst Judul 1 sampai 4.
- **Tebal/miring** membungkus teks terpilih; klik lagi untuk membuangnya.
- **Gambar** menampilkan berkas gambar di proyek. Pilih satu untuk menyisipkan `figure` lengkap dengan keterangan dan label, atau sisipkan kerangkanya dulu lalu ganti nama berkasnya.
- **Tabel** membuka kisi ukuran; arahkan ke jumlah baris dan kolom lalu klik.
- **Sitasi** menyisipkan `\cite{}` dan langsung membuka pencarian rujukan dari berkas `.bib`.

Toolbar tidak muncul saat membuka revisi lama atau jika Anda hanya bisa membaca proyek.

## Mode Visual (Beta)

Untuk berkas LaTeX, tombol **Kode | Visual** di kiri toolbar mengganti cara dokumen ditampilkan. Mode Visual menyembunyikan perintah yang sudah dikenalnya: judul tampil besar, `\textbf{}` tampil tebal, rumus dirender, `\cite{}` dan `\ref{}` menjadi label kecil, `\item` menjadi butir atau nomor, dan preambul dilipat. Begitu kursor menyentuh salah satunya, kode aslinya muncul lagi untuk diedit. Saat mengedit rumus terpisah, pratinjaunya tampil di bawahnya.

Isi berkas tetap kode LaTeX biasa, jadi kolaborasi, mode saran, komentar, dan riwayat bekerja seperti di mode Kode. Perintah yang belum dikenali (misalnya `figure` dan `tabular`) tetap tampil sebagai kode. Pilihan mode disimpan di browser ini. Mode Kode tetap menjadi bawaan.

## Simbol matematika

Tombol **Simbol** (Σ) di toolbar format membuka palet simbol untuk berkas Typst dan LaTeX: huruf Yunani, operator, relasi, panah, dan lainnya. Cari dengan nama (misalnya `alpha` atau `leq`) atau pilih kategori, lalu klik simbol untuk menyisipkan kodenya di posisi kursor. Palet tetap terbuka agar Anda bisa menyisipkan beberapa simbol berturut-turut; tekan Esc untuk menutupnya.

Di LaTeX, palet menyisipkan perintah seperti `\alpha`; letakkan di dalam mode matematika seperti `$...$`. Di Typst, simbol yang disisipkan di luar `$...$` otomatis dibungkus mode matematika.

## Cek ejaan

Saat Anda mengetik di berkas `.tex`, `.typ`, `.md`, atau `.txt`, kata yang tidak dikenal diberi garis bergelombang merah sesaat setelah Anda berhenti mengetik. Kata yang sedang diketik tidak ditandai sampai kursor berpindah. Perintah LaTeX, rumus, sitasi, label, rujukan, kode Typst, alamat web, komentar, dan preambule tidak diperiksa.

Klik kanan kata bergaris merah untuk memilih saran perbaikan, **Tambahkan ke kamus** agar kata itu tidak ditandai lagi, atau **Abaikan** untuk sesi ini saja. Perbaikan tercatat seperti ketikan biasa, termasuk di mode saran.

Tombol **Ejaan** di atas editor mengatur cek ejaan: menyalakan atau mematikannya, memilih kamus (Indonesia + Inggris, Indonesia saja, atau Inggris saja), dan menghapus kata dari kamus pribadi. Pengaturan dan kamus pribadi disimpan di browser yang Anda pakai. Kamus Indonesia berasal dari proyek hunspell-id (LibreOffice) yang daftar katanya dicocokkan dengan KBBI, dan kamus Inggris memakai ejaan Amerika. Keduanya diunduh sekali saat pertama dipakai, lalu bekerja di perangkat Anda tanpa mengirim teks ke server.

## Kerangka dan jumlah kata

Bagian **Kerangka** di bawah daftar berkas memuat semua judul bab dan bagian dokumen: `\part`, `\chapter`, `\section`, sampai `\paragraph` di LaTeX, atau `=`, `==`, dan seterusnya di Typst. Judul dari berkas yang dimuat lewat `\input`, `\include`, `\import`, atau `#include` ikut tampil sesuai urutan baca. Klik sebuah judul untuk membuka berkasnya di baris itu. Klik **Kerangka** untuk melipat atau membukanya; pilihan ini diingat browser.

Di sebelahnya tampil perkiraan jumlah kata seluruh dokumen, termasuk judul dan berkas yang dimuat. Rumus, kode, perintah, label, dan rujukan tidak dihitung, jadi angkanya bisa sedikit berbeda dari alat penghitung lain. Bila berkas yang sedang dibuka belum dimuat dari berkas utama, misalnya draf bab baru, kerangka dan jumlah kata hanya untuk berkas itu.

## Membaca pratinjau

Renderer canvas bawaan dioptimalkan untuk proses edit langsung. Gunakan toolbar pratinjau untuk menyesuaikan satu halaman penuh, menyesuaikan lebar halaman, zoom, atau membuat dan mengunduh PDF di browser.

Mengklik konten sumber yang didukung dapat menampilkan lokasi yang sesuai di pratinjau. Mengklik konten pratinjau yang terpetakan dapat kembali ke posisi sumbernya.

## Mengatasi error

Diagnostik kompilasi menunjukkan berkas dan lokasi sumber bila tersedia. Perbaiki error pertama dulu sebelum yang lain: satu kesalahan sintaks bisa memunculkan beberapa diagnostik lanjutan.

Unduhan paket dan kompiler disimpan di cache browser. Karena itu kompilasi pertama di suatu perangkat lebih lambat daripada edit berikutnya.

Sudah terbiasa dengan LaTeX? Buka panel **LaTeX → Typst** di editor.

- Tab **Konversi**: tempel rumus atau potongan LaTeX, hasil Typst muncul langsung. Klik **Sisipkan di kursor** untuk memasukkannya ke file `.typ` yang sedang dibuka (bila mode saran aktif, sisipan ini menjadi saran), atau **Salin hasil**. Rumus dikonversi lengkap; di luar rumus hanya perintah umum yang diterjemahkan, yaitu judul bagian, tebal/miring, sitasi, rujukan, label, daftar, catatan kaki, tautan, dan gambar. Perintah atau lingkungan lain, misalnya makro buatan sendiri atau TikZ, dibiarkan apa adanya dan diberi peringatan.
- Tab **Tabel padanan**: daftar perintah LaTeX yang umum beserta padanannya di Typst.

Konversi berjalan di browser Anda; teks yang ditempel tidak dikirim ke server.
