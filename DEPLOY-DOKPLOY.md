# Deploy Naskah FSTI ke Server FSTI (Dokploy)

Panduan operator untuk menjalankan Naskah FSTI di panel
<https://dokploy-fsti.myst-tech.com>, mengikuti *Panduan Pengguna Server FSTI*.
Login Google dijelaskan terpisah di [SETUP-GOOGLE.md](SETUP-GOOGLE.md).

## Gambaran

| Service | Jenis | Domain | Container Port | Penyimpanan |
|---|---|---|---|---|
| `naskah-db` | Database PostgreSQL 16 | tanpa domain | - | dikelola Dokploy |
| `naskah` | Application, sumber **Docker** | `naskah-fsti.myst-tech.com` | `8080` | Volume Mount `/data` |

- Image dibuild oleh GitHub Actions (`.github/workflows/naskah-image.yml`)
  setiap ada push ke `main`, lalu diterbitkan ke
  `ghcr.io/<akun-github>/naskah-fsti`. Build Rust dan web butuh jauh lebih dari
  kapasitas satu service, jadi tidak dilakukan di server, walaupun CPU/RAM
  service dinaikkan.
- Image hanya untuk `linux/amd64`. Bila server memakai ARM, ubah `platforms`
  di workflow.
- Kompilasi Typst dan LaTeX berjalan di browser pengguna. Server hanya
  menyimpan, menyinkronkan, dan melayani file, sehingga kebutuhan CPU/RAM-nya
  kecil.
- Tanpa MinIO: file gambar/PDF proyek disimpan di PostgreSQL, riwayat Git dan
  cache di volume `/data`.

## Kapasitas

Mulai dengan kapasitas standar (1 CPU / 1 GB) untuk `naskah` dan `naskah-db`,
lalu pantau tab **Monitoring** selama pemakaian nyata. Naikkan memori `naskah`
ke 2 GB bila pemakaian sering di atas ~70%, misalnya saat banyak dosen
menyunting bersamaan atau mengunggah file besar. Database juga perlu dinaikkan
bila ukuran data proyek terus bertambah.

## 1. Terbitkan image (sekali di awal)

1. Push ke `main`. Pantau workflow **Naskah FSTI image** di tab Actions GitHub.
   Build pertama bisa memakan 20–40 menit; berikutnya lebih cepat karena cache.
2. Setelah selesai, buka package `naskah-fsti` di profil GitHub (tab
   Packages) > **Package settings** > **Change visibility** > **Public**.
   Alternatifnya, biarkan privat dan isi kredensial registry GHCR di Dokploy.

## 2. Database

1. Project Naskah > environment **production** > **Create Service > Database**.
2. Pilih PostgreSQL 16, nama `naskah-db`, isi nama database, user, dan
   password yang kuat. **Create**, lalu **Deploy**.
3. Salin **Internal Connection URL**. External Port dibiarkan kosong.

## 3. Aplikasi

1. **Create Service > Application**, nama `naskah`.
2. Tab **General** > sumber **Docker**:
   `ghcr.io/<akun-github>/naskah-fsti:latest`. **Save**.
3. **Advanced > Volumes** > **Volume Mount**, path di container: `/data`.
4. Tab **Environment**: tempel isi [deploy/dokploy.env.example](deploy/dokploy.env.example),
   lalu ganti setiap `<...>`:
   - `DATABASE_URL`: Internal Connection URL dari langkah 2.
   - `<domain>`: `naskah-fsti.myst-tech.com`.
   - Client ID/secret Google dan redirect URI sesuai SETUP-GOOGLE.md.
   - `BOOTSTRAP_ADMIN_EMAILS`: email admin fakultas.
   - `ZOTERO_API_KEY_ENCRYPTION_KEY`: hasil `openssl rand -base64 32`. Simpan
     salinannya di tempat aman (pengelola sandi); kunci ini tidak bisa
     dipulihkan.
5. Tab **Domains** > **Add Domain**: Host `naskah-fsti.myst-tech.com`,
   Path `/`, Container Port `8080`, **HTTPS nonaktif**, Custom Entrypoint
   nonaktif.
6. **Deploy**. Migrasi database berjalan otomatis saat aplikasi mulai.

## 4. Pemeriksaan setelah deploy

1. `https://naskah-fsti.myst-tech.com/ready` menjawab HTTP 200 (database
   tersambung dan volume `/data` terpasang).
2. Login dengan akun Google `@lecturer.itk.ac.id`; akun di
   `BOOTSTRAP_ADMIN_EMAILS` melihat menu Admin.
3. Buat proyek dari template, ketik, pastikan pratinjau dan unduh PDF jalan.
4. Undang akun kedua; buka proyek di dua browser dan pastikan ketikan saling
   muncul (WebSocket lewat Traefik).
5. Akun di luar domain ITK harus ditolak.
6. Tab **Logs** tidak menunjukkan error berulang; tab **Monitoring** wajar.

## Pembaruan dan rollback

- **Pembaruan**: push ke `main`, tunggu workflow **Naskah FSTI image** hijau,
  lalu klik **Deploy** pada aplikasi `naskah-fsti` (tag `latest` ditarik ulang).
- **Rollback**: ganti image ke tag `sha-<commit>` versi sebelumnya (lihat
  ringkasan workflow atau daftar tag package), lalu **Deploy**. Migrasi bersifat
  maju saja, jadi rollback melewati migrasi baru hanya aman bila migrasi itu
  aditif; periksa `backend/migrations/` sebelum rollback jauh.

### Halaman kosong (kerangka loading terus) setelah deploy

Domain berada di belakang Cloudflare. Pada image sebelum perbaikan
`static_assets` (backend), file JavaScript yang diminta saat pergantian
container bisa dijawab dengan halaman HTML lalu disimpan Cloudflare hingga
4 jam. Console browser menampilkan *"Expected a JavaScript-or-Wasm module
script but the server responded with a MIME type of text/html"*.

Perbaikan: Cloudflare > domain `myst-tech.com` > **Caching** > **Configuration**
> **Purge Cache** > **Custom Purge**, isi URL file di folder `/assets/` yang
gagal (lihat tab Network), atau **Purge Everything** bila banyak. Purge hanya
menghapus cache, tidak menghapus data aplikasi. Sejak perbaikan itu, file aset
yang tidak ada dijawab 404 tanpa cache sehingga masalah ini tidak terulang.

## Backup

Data dosen ada di dua tempat dan keduanya perlu dicadangkan:

1. **PostgreSQL** (`naskah-db`): isi dokumen, akun, komentar, dan file proyek.
   Atur jadwal di halaman database > **Backups** (Dokploy) ke tujuan
   penyimpanan yang terpisah dari server ini.
2. **Volume `/data`**: riwayat versi (Git). Cadangkan berkala dari sisi server.

Uji pemulihan sekali sebelum dosen mulai memakai, ke database percobaan.
