## Kenapa kode dari AI sering gagal

Layanan AI seperti ChatGPT, Gemini, atau Claude biasanya menulis LaTeX untuk komputer yang punya TeX Live lengkap dan font sistem. Naskah mengompilasi LaTeX langsung di browser dengan XeLaTeX atau pdfLaTeX, sehingga ada beberapa hal yang tidak tersedia:

- font yang terpasang di komputer, misalnya Times New Roman, Arial, atau Calibri;
- fitur khusus LuaLaTeX, misalnya opsi babel `bidi=basic`, `\directlua`, atau paket `luacode`;
- paket yang menjalankan program luar (shell escape), misalnya `minted`.

Saat kompilasi gagal karena salah satu hal di atas, panel pratinjau menampilkan petunjuk beserta kode pengganti yang bisa langsung disalin.

## Prompt siap tempel untuk AI

Tempelkan teks berikut ke layanan AI **sebelum** meminta kode LaTeX, agar hasilnya langsung cocok dengan Naskah:

```text
Kode LaTeX ini akan dikompilasi dengan XeLaTeX di browser (TeX Live 2026, tanpa font sistem dan tanpa shell escape). Ikuti aturan berikut:
1. Jangan memanggil font berdasarkan nama sistem seperti \setmainfont{Times New Roman}. Pakai nama file TeX Live, misalnya:
   \setmainfont{texgyretermes}[Extension=.otf, UprightFont=*-regular, BoldFont=*-bold, ItalicFont=*-italic, BoldItalicFont=*-bolditalic]
2. Jangan memakai fitur khusus LuaLaTeX (\directlua, luacode, opsi babel bidi=basic).
3. Jangan memakai paket yang butuh shell escape (minted, svg, gnuplottex); untuk kode program pakai listings.
4. Pakai babel dengan bahasa indonesian untuk dokumen berbahasa Indonesia.
5. Gambar dirujuk dengan path relatif, misalnya \includegraphics{gambar/logo.png}.
6. Untuk daftar pustaka pakai BibTeX (natbib atau \bibliographystyle) atau biblatex dengan backend=bibtex. Biber tidak tersedia.
```

Kalau masih ada error, salin pesan error dari panel pratinjau ke AI yang sama dan sebutkan lagi bahwa kompilasinya memakai XeLaTeX di browser.

## Padanan font yang umum

Panggil font lewat **nama file** dengan pola berikut, lalu ganti nama dasarnya sesuai tabel:

```latex
\setmainfont{texgyretermes}[
  Extension      = .otf,
  UprightFont    = *-regular,
  BoldFont       = *-bold,
  ItalicFont     = *-italic,
  BoldItalicFont = *-bolditalic
]
```

| Font yang diminta | Pengganti di TeX Live | Nama dasar | Ekstensi dan akhiran |
|---|---|---|---|
| Times New Roman | TeX Gyre Termes | `texgyretermes` | `.otf`, `*-regular` |
| Arial, Helvetica | TeX Gyre Heros | `texgyreheros` | `.otf`, `*-regular` |
| Palatino, Book Antiqua | TeX Gyre Pagella | `texgyrepagella` | `.otf`, `*-regular` |
| Courier New (`\setmonofont`) | TeX Gyre Cursor | `texgyrecursor` | `.otf`, `*-regular` |
| Calibri | Carlito (ukuran huruf sama) | `Carlito` | `.ttf`, `*-Regular` |
| Cambria | Caladea (ukuran huruf sama) | `Caladea` | `.ttf`, `*-Regular` |
| Noto Serif / Noto Sans | Noto | `NotoSerif` / `NotoSans` | `.ttf`, `*-Regular` |
| Garamond | EB Garamond | `EBGaramond` | `.otf`, `*-Regular` |

Untuk akhiran berhuruf besar (`*-Regular`), tulis juga `*-Bold`, `*-Italic`, dan `*-BoldItalic`.

Font yang tidak ada di tabel dapat diunggah sendiri. Unduh file font berlisensi bebas (misalnya dari Google Fonts), unggah keempat varian (regular, bold, italic, bold italic) ke folder `fonts` di proyek, lalu tambahkan `Path = fonts/,` di awal daftar opsi `\setmainfont`. Pastikan nama file setelah tanda bintang sesuai dengan file yang diunggah.

## Error lain yang sering muncul

- **`File ... .sty` atau `.cls` not found**: paket atau kelas itu tidak ada di TeX Live. Jika berasal dari template jurnal atau kampus, unggah file `.sty`/`.cls` ke folder utama proyek.
- **`File ... .png not found`** atau **`Unable to load picture`**: gambar belum diunggah, ada di folder lain, atau huruf besar-kecil namanya berbeda (`Logo.PNG` tidak sama dengan `logo.png`).
- **`Undefined control sequence`**: perintah tidak dikenal. Biasanya karena paketnya belum dimuat di preamble atau perintahnya salah ketik.

Kompilasi pertama setelah memakai paket atau font baru bisa lebih lama karena file TeX Live diunduh dulu, lalu disimpan di cache browser.
