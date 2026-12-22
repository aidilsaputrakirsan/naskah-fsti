## Pratinjau LaTeX di browser

Proyek LaTeX dikompilasi langsung di browser dengan mesin pdfTeX atau XeTeX yang dipilih proyek. Berkas TeX Live yang diperlukan diambil melalui server dan disimpan di cache sesuai kebutuhan, sehingga kompilasi pertama yang memakai paket baru biasanya lebih lambat.

Gunakan XeTeX bila dokumen membutuhkan pemilihan font modern. Gunakan pdfTeX untuk paket konvensional yang mengharapkan mesin klasik.

Satu kompilasi dibatasi 15 menit, karena berjalan di perangkat Anda sendiri dan lamanya bergantung pada kecepatan laptop. Untuk buku atau laporan tebal yang banyak memakai TikZ/pgfplots:

- Pisahkan tiap bab ke berkasnya sendiri dengan `\include{bab1}`, lalu selama menulis tambahkan `\includeonly{bab3}` di preambule agar hanya bab yang sedang dikerjakan yang dikompilasi. Hapus baris itu sebelum mengunduh PDF akhir.
- Pilih pdfTeX bila dokumen tidak memakai `fontspec`; biasanya lebih cepat daripada XeTeX.
- Grafik TikZ/pgfplots yang sudah final bisa dijadikan PDF terpisah, lalu disisipkan dengan `\includegraphics`. `\tikzexternalize` tidak tersedia karena kompilasi tidak menjalankan perintah sistem.
- Opsi `draft` (misalnya `\documentclass[12pt,draft]{book}`) mengganti gambar dengan kotak sehingga pratinjau lebih ringan.

## Lompat antara sumber dan PDF

Klik sebuah baris di editor untuk menggulir pratinjau ke posisi baris itu di PDF. Sebaliknya, klik teks di pratinjau untuk membuka berkas dan baris sumbernya, termasuk bab yang dimuat lewat `\input` atau `\include`. Penanda posisi ini (SyncTeX) dibuat setiap kompilasi, jadi bila Anda baru mengubah teks, tunggu pratinjau diperbarui agar lompatan tetap tepat. Teks dari paket atau kelas dokumen, misalnya nomor halaman, tidak punya baris sumber di proyek, sehingga kliknya diabaikan.

## Sitasi dan rujukan

Saat Anda mengetik `\cite{` (juga `\citep{`, `\citet{`, `\parencite{`, `\textcite{`, dan sejenisnya), editor menampilkan daftar rujukan dari semua berkas `.bib` di proyek. Ketik sebagian kunci, nama penulis, atau kata dari judul untuk menyaring daftar, lalu tekan Enter. Setelah koma, daftar muncul lagi untuk rujukan berikutnya, tanpa rujukan yang sudah dikutip. Berkas `.bib` hasil sinkron Zotero ikut terbaca otomatis.

Paragraf pertama setelah judul bab tidak menjorok secara bawaan LaTeX. Template Naskah FSTI sudah memuat `\usepackage{indentfirst}` agar mengikuti kebiasaan penulisan Indonesia; tambahkan baris itu sendiri bila memakai preambule dari luar.

## Kompatibilitas dan hasil

Runtime browser mencakup alur kerja dokumen yang umum, tetapi bukan instalasi TeX Live desktop yang lengkap. Shell escape dan program host tidak tersedia. Build PDF native di latar belakang tidak tersedia di server Naskah FSTI.

Menempelkan kode LaTeX dari ChatGPT, Gemini, atau layanan AI lain? Baca **Memakai kode LaTeX dari AI** untuk padanan font dan prompt siap tempel, agar kodenya langsung bisa dikompilasi.

Untuk dokumen baru, pertimbangkan Typst: kompilasinya jauh lebih cepat di browser. Panel **Bantuan LaTeX → Typst** di editor membantu menerjemahkan perintah yang sudah biasa Anda pakai.
