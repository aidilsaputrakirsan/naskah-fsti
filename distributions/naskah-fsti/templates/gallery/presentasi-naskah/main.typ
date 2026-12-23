// =====================================================================
// PRESENTASI NASKAH FSTI (16:9)
//
// Cara pakai:
// 1. Isi identitas di #show: presentasi.with(...) di bawah.
// 2. Setiap slide isi: #slide[Judul berupa kalimat kesimpulan][isi bukti].
//    Contoh judul yang baik: "Area parkir mencatat PM2.5 dua kali lipat
//    ruang kelas", bukan sekadar "Hasil".
// 3. #bagian[Judul] membuat slide pembatas; #agenda() terisi otomatis.
// 4. Komponen siap pakai: kolom, angka-kunci, grafik-batang, alur,
//    kutipan, kotak-visual, sorot, sumber, slide-pustaka, penutup.
// 5. Ganti warna seluruh slide lewat `warna: rgb("#0582e1")`.
// 6. Unduh PDF untuk presentasi (mode layar penuh di pembaca PDF).
//
// Seluruh angka di bawah adalah DATA CONTOH untuk ilustrasi template.
// =====================================================================

#import "naskah-slide.typ": *

#show: presentasi.with(
  judul: [Sistem pemantauan kualitas udara berbasis IoT di lingkungan kampus],
  subjudul: [Seminar hasil Penelitian Dosen Pemula 2026],
  penyaji: [Nama Penyaji, S.Kom., M.Kom.],
  afiliasi: [Program Studi Informatika, Fakultas Sains dan Teknologi Informasi, ITK],
  acara: [Seminar Hasil Penelitian LPPM ITK],
  tanggal: [1 Juni 2026],
  judul-singkat: [Pemantauan kualitas udara kampus],
  logo: (image("aset/logo-itk.png"), image("aset/logo-fsti.png")),
)

#agenda()

// ---------------------------------------------------------------------
#bagian[Latar belakang][Mengapa kualitas udara kampus perlu dipantau.]

#slide[Kampus belum memiliki satu pun titik pantau kualitas udara permanen][
  #angka-kunci(
    ("0", [titik pantau permanen], [Pengukuran selama ini manual dan sesekali.]),
    ("4.200", [sivitas aktif per hari], [Mahasiswa, dosen, dan tenaga kependidikan.]),
    ("3", [area diduga rawan], [Parkir, kantin, dan bengkel praktikum.]),
  )
  #sumber[Data contoh untuk ilustrasi template.]
]

#slide[Penelitian ini menjawab satu pertanyaan utama][
  #v(0.6cm)
  #kutipan(
    [Seberapa jauh perbedaan kadar PM2.5 antar-area kampus pada jam sibuk, dan dapatkah sensor berbiaya rendah memantaunya secara andal?],
    sumber: [Rumusan masalah penelitian],
  )
]

// ---------------------------------------------------------------------
#bagian[Metode][Rancangan sistem, lokasi sensor, dan cara menghitung indeks.]

#slide[Lima node sensor mengirim data setiap menit ke server kampus][
  #alur(
    ("Ukur", [Sensor PM2.5 dan suhu di lima titik kampus.]),
    ("Kirim", [Mikrokontroler mengirim data lewat Wi-Fi kampus tiap 60 detik.]),
    ("Simpan", [Server menyimpan deret waktu dan memeriksa data hilang.]),
    ("Tampilkan", [Dasbor web menampilkan indeks dan peringatan.]),
  )
  #sumber[Diadaptasi dari rancangan pada @pengarang2022iot.]
]

#slide[Setiap node dirakit dari komponen yang mudah diganti][
  #kolom(rasio: (1fr, 1.1fr))[
    - Sensor partikulat optik untuk PM2.5
    - Mikrokontroler dengan Wi-Fi bawaan
    - Catu daya cadangan untuk 6 jam
    - Rumah sensor tahan hujan
  ][
    #kotak-visual[Foto prototipe node sensor \ ganti dengan `image("foto.jpg", width: 100%)`]
  ]
]

#slide[Konsentrasi PM2.5 dikonversi ke indeks agar mudah dibaca][
  #v(0.4cm)
  $ I = (I_a - I_b) / (X_a - X_b) (X_x - X_b) + I_b $
  #v(0.6cm)
  #kolom(rasio: (1fr, 1fr))[
    #set text(size: 17pt)
    $I$: indeks hasil perhitungan \
    $I_a, I_b$: batas atas dan bawah indeks
  ][
    #set text(size: 17pt)
    $X_a, X_b$: batas atas dan bawah konsentrasi \
    $X_x$: konsentrasi terukur (µg/m³)
  ]
]

// ---------------------------------------------------------------------
#bagian[Hasil][Temuan utama selama 30 hari pengukuran.]

#slide[Area parkir mencatat PM2.5 #sorot[dua kali lipat] ruang kelas pada jam sibuk][
  #grafik-batang(
    satuan: "µg/m³",
    sorot: 0,
    ("Area parkir", 48),
    ("Kantin", 35),
    ("Bengkel praktikum", 31),
    ("Perpustakaan", 25),
    ("Ruang kelas", 24),
  )
  #sumber[Rata-rata pukul 07.00–09.00, 30 hari. Data contoh untuk ilustrasi template.]
]

#slide[Sensor berbiaya rendah cukup andal setelah dikalibrasi][
  #table(
    columns: (2fr, 1fr, 1fr),
    align: (left, right, right),
    [Ukuran kinerja], [Sebelum kalibrasi], [Sesudah kalibrasi],
    [Korelasi dengan alat acuan ($R^2$)], [0,71], [0,93],
    [Galat rata-rata (µg/m³)], [9,4], [3,1],
    [Data terkirim], [96,8%], [98,9%],
  )
  #sumber[Metode kalibrasi mengikuti @penulis2024sensor. Data contoh.]
]

// ---------------------------------------------------------------------
#bagian[Kesimpulan][Apa artinya bagi kampus, dan langkah berikutnya.]

#slide[Tiga langkah tindak lanjut yang kami usulkan][
  #kolom(rasio: (1.3fr, 1fr))[
    + Pasang node permanen di area parkir dan kantin.
    + Tampilkan indeks di layar informasi gedung.
    + Uji penanaman vegetasi penyangga di area parkir.
  ][
    #angka-kunci(("Rp 1,2 jt", [biaya per node], [Perkiraan, belum termasuk pemasangan.]))
  ]
]

#slide-pustaka("pustaka.bib")

#penutup(
  [Sensor berbiaya rendah yang dikalibrasi cukup untuk memetakan area rawan polusi di kampus.],
  kontak: [Nama Penyaji · nama.penyaji\@lecturer.itk.ac.id · Program Studi Informatika ITK],
)
