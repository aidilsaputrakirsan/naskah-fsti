## Pratinjau LaTeX di browser

Proyek LaTeX dikompilasi langsung di browser dengan mesin pdfTeX atau XeTeX yang dipilih proyek. Berkas TeX Live yang diperlukan diambil melalui server dan disimpan di cache sesuai kebutuhan, sehingga kompilasi pertama yang memakai paket baru biasanya lebih lambat.

Gunakan XeTeX bila dokumen membutuhkan pemilihan font modern. Gunakan pdfTeX untuk paket konvensional yang mengharapkan mesin klasik.

## Kompatibilitas dan hasil

Runtime browser mencakup alur kerja dokumen yang umum, tetapi bukan instalasi TeX Live desktop yang lengkap. Shell escape dan program host tidak tersedia. Build PDF native di latar belakang tidak tersedia di server Naskah FSTI.

Menempelkan kode LaTeX dari ChatGPT, Gemini, atau layanan AI lain? Baca **Memakai kode LaTeX dari AI** untuk padanan font dan prompt siap tempel, agar kodenya langsung bisa dikompilasi.

Untuk dokumen baru, pertimbangkan Typst: kompilasinya jauh lebih cepat di browser. Panel **Bantuan LaTeX → Typst** di editor membantu menerjemahkan perintah yang sudah biasa Anda pakai.
