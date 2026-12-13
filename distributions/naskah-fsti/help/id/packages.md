## Mengimpor paket

Gunakan sintaks paket Typst biasa, misalnya:

```typst
#import "@preview/cetz:0.4.2": *
```

Server memvalidasi dan menyimpan cache arsip Typst Universe, lalu memberikannya ke kompiler di browser. Paket yang belum ada di cache membutuhkan akses jaringan saat kompilasi pertamanya.

Deployment juga dapat menyediakan paket privat atau bawaan melalui katalog aktifnya. Impor dengan versi katalog yang persis:

```typst
#import "@local/nama-paket:1.2.3": *
```

Paket `@local` tidak pernah dicari ke Typst Universe. Bila paket dengan versi tersebut tidak ada di katalog deployment, permintaan gagal.

## Menambahkan aset proyek

Seret berkas ke **Berkas** atau gunakan tombol unggah. Gunakan path relatif dan garis miring (`/`) di sumber Typst.

```typst
#image("gambar/hasil.png", width: 70%)
```

Gambar besar memperlama unggah, sinkronisasi, dan kompilasi di browser. Perkecil gambar sumber sesuai resolusi yang benar-benar dibutuhkan dokumen.

Paket dapat menjalankan kode Typst saat kompilasi. Periksa paket yang belum dikenal dan tetapkan versi secara eksplisit agar proyek dapat direproduksi.
