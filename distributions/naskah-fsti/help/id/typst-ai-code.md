## Kenapa kode Typst dari AI sering gagal

Typst berkembang cepat, sedangkan layanan AI seperti ChatGPT, Gemini, atau Claude banyak belajar dari contoh Typst versi lama. Naskah memakai **Typst 0.15** di browser, sehingga kode dari AI sering tersandung hal berikut:

- fungsi lama yang sudah dihapus, misalnya `locate(loc => ...)`, `style(s => ...)`, atau `pattern(...)` (sekarang `context` dan `tiling`);
- font yang tidak tersedia, misalnya Times New Roman atau Arial; Typst hanya memberi peringatan lalu diam-diam memakai font lain;
- paket Typst Universe dengan nomor versi karangan atau API versi lama;
- path gambar atau berkas pustaka yang tidak sama dengan berkas di proyek.

## Prompt siap tempel untuk AI

Tempelkan teks berikut ke layanan AI **sebelum** meminta kode Typst, agar hasilnya langsung cocok dengan Naskah:

```text
Kode Typst ini akan dikompilasi dengan Typst 0.15 di browser. Ikuti aturan berikut:
1. Pakai sintaks Typst terbaru. Jangan pakai fungsi yang sudah dihapus seperti locate(loc => ...), style(s => ...), atau pattern(...); pakai context dan tiling.
2. Font yang tersedia hanya: Liberation Serif (pengganti Times New Roman), Liberation Sans (pengganti Arial), Libertinus Serif, New Computer Modern, dan DejaVu Sans Mono. Jangan memakai font lain.
3. Paket Typst Universe boleh dipakai dengan versi lengkap yang benar-benar ada, misalnya #import "@preview/cetz:0.4.2": *. Kalau ragu, kerjakan tanpa paket.
4. Untuk dokumen berbahasa Indonesia pakai #set text(lang: "id").
5. Gambar dan pustaka dirujuk dengan path relatif, misalnya #image("gambar/logo.png") dan #bibliography("pustaka.bib").
6. Tulis satu berkas main.typ yang lengkap dan bisa langsung dikompilasi.
```

Kalau masih ada error, salin pesan error dari panel pratinjau ke AI yang sama dan sebutkan lagi bahwa kompilasinya memakai Typst 0.15.

## Lebih cepat: mulai dari template

Untuk dokumen berformat resmi seperti tugas akhir, proposal LPPM, atau modul praktikum, buat proyek dari **Galeri** lebih dulu. Setelah itu, minta AI menulis **isi bab** saja, bukan format dokumennya. Sampul, halaman pengesahan, dan tata letak dari template tetap utuh, dan isi dari AI tinggal ditempel di bagian yang sesuai.

## Padanan font

| Font yang diminta | Pakai di Typst |
|---|---|
| Times New Roman | `"Liberation Serif"` (ukuran huruf sama) |
| Arial, Helvetica | `"Liberation Sans"` (ukuran huruf sama) |
| Computer Modern (gaya LaTeX) | `"New Computer Modern"` |
| Courier New, Consolas | `"DejaVu Sans Mono"` |

```typst
#set text(font: "Liberation Serif", size: 12pt, lang: "id")
```

Font lain dapat diunggah sendiri: unggah berkas `.ttf` atau `.otf` berlisensi bebas (misalnya dari Google Fonts) ke proyek, lalu panggil dengan nama keluarganya.

## Error yang sering muncul

- **`unknown variable: locate`**, **`unknown variable: style`**, atau **`only element functions can be used as selectors`**: kode memakai sintaks lama. Ganti dengan `context`, misalnya `#context counter(page).display()`.
- **`unknown variable: pattern`**: ganti `pattern` dengan `tiling`.
- **Peringatan `unknown font family`**: font tidak tersedia. Ganti sesuai tabel padanan font di atas.
- **`package not found`** atau paket gagal dimuat: nama atau versi paket salah. Cek versi yang ada di Typst Universe.
- **`file not found`**: gambar atau `.bib` belum diunggah, ada di folder lain, atau huruf besar-kecil namanya berbeda.
