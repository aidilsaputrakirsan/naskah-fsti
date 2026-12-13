# Setup Login Google ITK

Panduan membuat OAuth Client Google untuk Naskah FSTI, lalu mengisi variabel
lingkungan di server. Semuanya gratis: Google OAuth/OpenID Connect tidak berbayar.

## Cara kerjanya

1. Pengguna menekan **Masuk dengan Google ITK**. Google menampilkan pemilih akun
   (dengan petunjuk `hd=itk.ac.id`).
2. Google mengembalikan ID token ke `/v1/auth/oidc/callback`. Backend memverifikasi
   tanda tangan (JWKS Google), `aud` (Client ID kita), `exp`, nonce, dan state.
3. Backend mewajibkan `email_verified = true`, lalu mencocokkan domain email
   **persis** dengan `ALLOWED_EMAIL_DOMAINS`:

   | Domain email | Peran |
   |---|---|
   | `@lecturer.itk.ac.id` | dosen |
   | `@staff.itk.ac.id` | staf |
   | `@student.itk.ac.id` | mahasiswa |

   Domain lain (misalnya `@gmail.com` atau `x@lecturer.itk.ac.id.evil.com`)
   ditolak. Pengguna diarahkan kembali ke halaman masuk dengan pesan yang jelas,
   dan penolakan dicatat di audit log (hanya domainnya, bukan alamat lengkap).
4. Peran disimpan di akun dan diperbarui setiap kali login.

Parameter `hd` hanya petunjuk tampilan. Keamanan tidak bergantung padanya, karena
pengecekan domain selalu dilakukan di backend.

## 1. Buat project di Google Cloud Console

1. Buka <https://console.cloud.google.com> dengan akun **@itk.ac.id** yang berada
   di organisasi Google Workspace ITK. Akun pribadi `@gmail.com` tidak bisa memilih
   tipe "Internal".
2. Pilih atau buat project, misalnya `naskah-fsti`, di bawah organisasi `itk.ac.id`.

## 2. OAuth consent screen

1. Buka **Google Auth Platform → Branding** (di versi lama: *APIs & Services →
   OAuth consent screen*).
2. **User type: Internal.** Dengan tipe ini hanya akun di tenant Google Workspace
   ITK yang bisa login, dan aplikasi tidak perlu diverifikasi Google.
3. Isi nama aplikasi `Naskah FSTI ITK`, email dukungan, dan logo (opsional).
4. **Data Access / Scopes:** cukup `openid`, `email`, dan `profile`.
   Ketiganya non-sensitif.

> Jika ternyata akun `@student.itk.ac.id` berada di tenant Workspace **terpisah**
> (login mahasiswa ditolak Google dengan pesan "org_internal"), ganti tipe ke
> **External**, lalu publikasikan aplikasi ("In production"). Dengan scope dasar
> di atas, verifikasi Google tidak diperlukan. Pembatasan domain tetap dijaga
> backend lewat `ALLOWED_EMAIL_DOMAINS`.

## 3. Buat OAuth Client ID

1. Buka **Google Auth Platform → Clients → Create client** (versi lama:
   *Credentials → Create credentials → OAuth client ID*).
2. **Application type:** Web application. **Name:** `Naskah FSTI`.
3. **Authorized JavaScript origins:** kosongkan, karena alurnya server-side.
4. **Authorized redirect URIs** (harus persis, termasuk path):
   - Lokal: `http://localhost:8080/v1/auth/oidc/callback`
   - Produksi: `https://<domain-produksi>/v1/auth/oidc/callback`,
     misalnya `https://aidil-naskah-fsti.myst-tech.com/v1/auth/oidc/callback`
5. Simpan **Client ID** dan **Client secret**. Secret hanya diisi di panel
   Dokploy atau `.env` lokal, **jangan pernah di-commit**.

## 4. Variabel lingkungan

### Produksi (tab Environment di Dokploy)

```env
GOOGLE_CLIENT_ID=<client-id>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<client-secret>
GOOGLE_HOSTED_DOMAIN=itk.ac.id
OIDC_REDIRECT_URI=https://<domain-produksi>/v1/auth/oidc/callback
IDENTITY_PROVIDER_DISPLAY_NAME=Google ITK
ALLOWED_EMAIL_DOMAINS=lecturer.itk.ac.id=dosen,staff.itk.ac.id=staf,student.itk.ac.id=mahasiswa
STUDENT_CAN_CREATE_PROJECT=false

# Hanya Google: matikan login/daftar dengan kata sandi dan akses tamu.
AUTH_ALLOW_OIDC=true
AUTH_ALLOW_LOCAL_LOGIN=false
AUTH_ALLOW_LOCAL_REGISTRATION=false
AUTH_ANONYMOUS_MODE=off
AUTH_BOOTSTRAP_ADMIN_VIA_LOCAL_REGISTRATION=false
AUTH_DEV_HEADER_ENABLED=false
COOKIE_SECURE=true

# Admin fakultas/prodi: email persis, dipromosikan setelah login Google terverifikasi.
BOOTSTRAP_ADMIN_EMAILS=admin1@lecturer.itk.ac.id,admin2@staff.itk.ac.id
```

Variabel `AUTH_*` mengalahkan pengaturan di panel Admin. Akibatnya, admin tidak
bisa menyalakan kembali login kata sandi atau akses tamu dari UI. Untuk mode tamu,
override ini juga berlaku pada pengecekan akses link berbagi, bukan hanya di UI.

### Lokal

Tambahkan Client ID dan secret yang sama ke `.env`, lalu set
`OIDC_REDIRECT_URI=http://localhost:8080/v1/auth/oidc/callback`. Untuk
pengembangan tanpa Google, biarkan `GOOGLE_CLIENT_ID` dan `ALLOWED_EMAIL_DOMAINS`
kosong, lalu pakai akun lokal.

## 5. Uji coba setelah deploy

1. Login dengan akun `@lecturer.itk.ac.id`. Halaman Profil harus menampilkan
   peran **Dosen**, dan tombol **Proyek baru** tersedia.
2. Login dengan akun `@student.itk.ac.id`. Peran harus **Mahasiswa**. Dasbor
   menampilkan pemberitahuan, bukan tombol "Proyek baru", dan pembuatan proyek
   lewat API ditolak (403).
3. Login dengan akun `@gmail.com`. Pengguna kembali ke halaman masuk dengan pesan
   "Akun Google ini tidak diizinkan…".
4. Admin (`BOOTSTRAP_ADMIN_EMAILS`) bisa membuka menu Admin, tetapi tetap tidak
   bisa membuka proyek dosen yang tidak mengundangnya.

## Catatan

- Kalau domain email berubah, cukup ubah `ALLOWED_EMAIL_DOMAINS`. Peran akun ikut
  berubah pada login berikutnya.
- Konfigurasi `ALLOWED_EMAIL_DOMAINS` yang salah format membuat server menolak
  start, dengan pesan yang menyebut entri yang salah. Ini disengaja, supaya
  allowlist tidak diam-diam mati.
- Kuota penyimpanan per peran (dosen 2 GB, staf 1 GB) dikerjakan di Fase 4.
