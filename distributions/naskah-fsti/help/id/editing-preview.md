## Mengedit sumber

Pilih berkas teks di **Berkas** lalu edit di panel tengah. Editor menyediakan penyorotan sintaks Typst, undo/redo, pencarian, dan pintasan standar sistem operasi.

Perubahan dari kolaborator digabungkan ke dokumen yang sedang aktif. Indikator kehadiran menunjukkan siapa yang sedang terhubung.

## Simbol matematika

Tombol **Simbol** di atas editor membuka palet simbol untuk berkas Typst dan LaTeX: huruf Yunani, operator, relasi, panah, dan lainnya. Cari dengan nama (misalnya `alpha` atau `leq`) atau pilih kategori, lalu klik simbol untuk menyisipkan kodenya di posisi kursor. Palet tetap terbuka agar Anda bisa menyisipkan beberapa simbol berturut-turut; tekan Esc untuk menutupnya.

Di LaTeX, palet menyisipkan perintah seperti `\alpha`; letakkan di dalam mode matematika seperti `$...$`. Di Typst, simbol yang disisipkan di luar `$...$` otomatis dibungkus mode matematika.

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
