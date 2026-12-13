# AUDIT.md – Audit TOSS sebagai fondasi Naskah FSTI

- Tanggal: 13 Desember 2026
- Revisi yang diaudit: `aecacb6` (upstream `gzz2000/TOSS` main, commit terakhir 27 Sep 2026)
- Metode: statis (baca kode + scan otomatis), lalu **runtime** di localhost
  (Docker/Colima, `compose.build.yaml` tanpa MinIO): registrasi akun lokal, membuat
  proyek Typst, uji IDOR otomatis, `cargo test`, `cargo audit`. Hasil runtime ada di §2.4.

---

## 1. Peta arsitektur

### 1.1 Gambaran umum
Modular monolith Rust/Axum (~62 ribu baris, 278 file) yang juga menyajikan SPA React
(307 file TS/TSX). Satu origin, satu replika Core (ADR 0004: room Yjs dan lock Git
disimpan di memori proses, jadi **tidak bisa di-scale horizontal**). Untuk satu
fakultas ini tidak jadi masalah.

```
Browser: React + CodeMirror + Yjs, worker Typst (WASM), worker BusyTeX (LaTeX, opsional)
   │  REST /v1/*  +  WebSocket /v1/realtime/ws  +  Git smart-HTTP
   ▼
Core (Axum): access | workspace | collaboration | versioning | templates |
             document_processing | external_repositories | typst_runtime | latex_runtime
   ├─ PostgreSQL 16 (akun, izin, isi dokumen, state Yjs, job, artefak PDF)
   ├─ Volume Git persisten (riwayat revisi lokal)
   └─ MinIO/S3 (aset biner proyek, opsional)
Worker LaTeX native (opsional, image terpisah, bubblewrap + AppArmor)
```

### 1.2 Modul backend (`backend/src/`)
| Modul | Isi |
|---|---|
| `access/` | login lokal (Argon2), OIDC generik, login via provider Git, sesi, PAT, organisasi, grant, share link, guest session, site admin |
| `workspace/` | proyek, file, dokumen, aset, arsip ZIP (ekspor), salin proyek, thumbnail, settings |
| `collaboration/` | WebSocket, room, persistensi update Yjs, re-otorisasi via *access epoch* |
| `versioning/` | Git lokal, revisi, smart-HTTP (clone/push pakai PAT) |
| `templates/` | template bawaan, personal, dan organisasi |
| `document_processing/` | job durable (build PDF LaTeX native, ekspor PPTX), lease worker, artefak |
| `external_repositories/` | sinkron ke GitHub/GitLab/Gitea/Codeberg (OAuth grant terenkripsi) |
| `typst_runtime/`, `latex_runtime/` | proxy + cache paket Typst Universe / TeX Live |
| `audit/` | `record_event` → tabel `audit_events` |

### 1.3 Database
Dua migrasi (`202607120001_baseline.sql`: 52 tabel, `202607140001_document_processing.sql`:
9 tabel). Tabel kunci: `users`, `local_accounts`, `user_login_identities`, `auth_sessions`,
`auth_settings`, `projects`, `project_roles`, `project_organization_access`,
`project_share_links`, `anonymous_share_sessions`, `documents`, `project_assets`,
`collab_doc_updates`, `collab_doc_latest_snapshots`, `revisions*`, `git_*`,
`organizations`, `organization_memberships`, `personal_access_tokens`, `audit_events`,
`processing_*`. Ada tabel `comments` **tapi tidak dipakai oleh kode backend mana pun**
(fitur komentar belum ada).

### 1.4 Alur auth
1. Login: lokal (email+password, Argon2), OIDC generik (`openidconnect` v4,
   discovery, state + nonce disimpan di `oidc_states`), atau provider Git.
2. Sukses → token acak, disimpan sebagai SHA-256 di `auth_sessions`, cookie
   `typst_session` (HttpOnly, SameSite=Lax, Secure mengikuti `COOKIE_SECURE`), TTL 12 jam.
3. Identitas federasi = `(authority_kind, authority_id, subject)`, akun **tidak**
   di-merge berdasarkan email (bagus).
4. `BOOTSTRAP_ADMIN_EMAILS`: akun dengan email yang cocok dipromosikan jadi site admin
   saat register/login.

### 1.5 Alur otorisasi proyek
`access/authorization.rs`: `ensure_project_access` (user, guest session, share token) dan
`ensure_project_role` (user saja). Kapabilitas dihitung dari `project_roles` dan
`project_organization_access` × `organization_memberships`
(`access/resolution_persistence.rs:31`). Read < Write < Manage/GitSync. **Site admin tidak
punya bypass** ke isi proyek.

### 1.6 Alur kolaborasi Yjs
`GET /v1/realtime/ws` → `ensure_project_access(Read)` sebelum upgrade
(`collaboration/websocket.rs:294`) → subscribe room → revalidasi → bootstrap state. Setiap
mutasi dicek ulang `AccessNeed::Write` (`:623`), dan perubahan izin menaikkan *access
epoch* sehingga koneksi lama diputus/di-reauthorize (`:719`). Update dipersist sebelum ACK.

### 1.7 Alur compile
- **Typst**: sepenuhnya di browser (worker WASM, render vektor inkremental). Server hanya
  menyajikan file proyek ke klien yang berhak dan mem-proxy paket dari
  `packages.typst.org` (nama/versi divalidasi, arsip dibatasi ukuran/jumlah file).
  Tidak ada compile Typst di server, jadi path traversal saat compile **tidak relevan**
  di sisi server.
- **LaTeX**: preview di browser (BusyTeX). Build PDF native opsional lewat worker terpisah
  (profil Compose `processing`, mati secara default): bubblewrap, AppArmor,
  `cap_drop: ALL`, `no-new-privileges`, tmpfs `/work`. Catatan: `seccomp=unconfined`.
  Core menangkap snapshot proyek secara immutable, dan hasil ZIP dari worker divalidasi
  (`document_processing/workspace_bundle.rs`: menolak symlink, nama ganda, dan path
  tidak aman, plus batas ukuran ekspansi).

---

## 2. Audit keamanan

### 2.1 Ringkasan temuan
| ID | Tingkat | Temuan | Lokasi |
|---|---|---|---|
| H1 | ✅ Diperbaiki `99e3b46` (Tinggi) | Stored XSS via `content_type` aset yang dikendalikan klien | `workspace/assets_http.rs:28-33, 152-168` |
| H2 | ✅ Diperbaiki `e7711dc` (Tinggi) | Promosi admin & identitas OIDC tanpa verifikasi email | `access/oidc_protocol.rs` (`identity_profile`), `access/federated_account.rs:80`, `access/local_account/registration.rs:197` |
| H3 | ✅ Diperbaiki `9ff6c0a` (Tinggi) | `pdfjs-dist` rentan eksekusi JS dari PDF berbahaya | `web/package.json` |
| M1 | ✅ Diperbaiki Fase 4 (Sedang) | Tidak ada rate limit sama sekali (login, API, WS, upload). Sekarang endpoint login/registrasi/temporary-login dibatasi per IP (`AUTH_RATE_LIMIT_PER_MINUTE`, OIDC 6×). Batas umum API/WS/upload tetap di reverse proxy (Fase 7) | `server/rate_limit.rs` |
| M2 | ✅ Diperbaiki `b76b054` (Tinggi, lihat §7) | WebSocket tidak memeriksa header `Origin`; cookie tanpa prefix `__Host-` | `collaboration/websocket.rs`, `access/session_http.rs` |
| M3 | ✅ Diperbaiki Fase 4 (Sedang) | Site admin bisa menambahkan dirinya ke organisasi yang punya akses proyek. Sekarang admin tidak bisa memetakan grup OIDC yang ia ikuti sendiri, dan setiap perubahan keanggotaan dicatat di audit | `access/oidc_group_http.rs`, `access/oidc_http.rs` |
| M4 | ✅ Diperbaiki Fase 4 (Sedang) | Default produksi terbuka: registrasi lokal ON, `COOKIE_SECURE=false`. Sekarang login/registrasi lokal default OFF bila `ALLOWED_EMAIL_DOMAINS` diisi, dan HSTS dikirim saat `COOKIE_SECURE=true` (tetap wajib diset `true` di produksi) | `access/auth_settings.rs`, `server/mod.rs` |
| M5 | ✅ Diperbaiki Fase 4 (Sedang) | Tidak ada kuota penyimpanan per user. Sekarang kuota per peran + override admin | `workspace/storage_quota.rs` |
| L1 | ✅ Diperbaiki Fase 4 (Rendah) | `AUTH_DEV_HEADER_ENABLED=true` → impersonasi siapa pun via header `x-user-id`. Sekarang server menolak start bila aktif bersama `COOKIE_SECURE=true` atau `APP_URL` https | `server/mod.rs` |
| L2 | Rendah | Oracle keberadaan proyek (404 vs 403) | `workspace/project_copy.rs` |
| L3 | ✅ Diperbaiki Fase 4 (Rendah) | Tanpa PKCE di OIDC. Sekarang PKCE S256, verifier disimpan di `oidc_states.pkce_verifier` | `access/oidc_protocol.rs` |
| L6 | ✅ Diperbaiki Fase 3 (Sedang) | `AUTH_ANONYMOUS_MODE` di env tidak berlaku saat otorisasi share token/sesi tamu (`authorization.rs` membaca DB langsung), sehingga mode tamu yang dinyalakan lewat panel Admin tetap aktif walau env `off` | `access/authorization.rs` |
| L4 | ✅ Diperbaiki Fase 4 (Rendah) | `SESSION_SECRET` di `.env.example` tidak dipakai kode (menyesatkan). Dihapus dari `.env.example` dan panduan deploy | `.env.example` |
| L5 | ✅ Dimitigasi Fase 4 (Rendah–Sedang) | WebSocket menerima `?session_token=` / `?share_token=` di query URL. Web client tidak pernah mengirim `session_token` (pakai cookie), dan log request aplikasi kini hanya mencatat path. `share_token` memang sudah ada di URL `/share/{token}`; matikan access log Traefik yang mencatat query | `collaboration/websocket.rs`, `server/mod.rs` |
| O1 | Operasional | Image `minio/minio` dan `minio/mc` sudah tidak bisa ditarik dari Docker Hub, jadi `compose.build.yaml` default gagal | `compose.build.yaml` |

### 2.2 Detail

**H1: Stored XSS lewat upload aset.** `UploadAssetInput.content_type` diambil mentah dari
JSON klien, disimpan, lalu dipakai apa adanya sebagai header `Content-Type` di
`GET /v1/projects/{id}/assets/{asset_id}/raw`. CSP aplikasi mengizinkan
`script-src 'self'`, jadi kolaborator dengan izin write bisa mengunggah `x.js`
(`text/javascript`) dan `x.html` (`text/html`) yang memuat
`<script src="/v1/projects/…/raw">`. Script itu akan jalan di origin aplikasi dengan sesi
korban (misalnya mahasiswa bimbingan → dosen pembimbing). **Perbaikan:** tentukan tipe
di server (allowlist: gambar, PDF, font, teks), sajikan sisanya sebagai
`application/octet-stream` + `Content-Disposition: attachment`, dan tambahkan
`Content-Security-Policy: sandbox` di endpoint `/raw`.

**H2: Identitas tanpa verifikasi.** (a) Klaim `email_verified` tidak pernah dicek. Kalau
klaim email kosong, sistem memakai `{sub}@oidc.local`. (b) Belum ada allowlist domain
email. (c) `BOOTSTRAP_ADMIN_EMAILS` mempromosikan akun hanya berdasarkan string email,
termasuk lewat **registrasi lokal yang tidak memverifikasi email**, padahal registrasi
lokal aktif secara default. Akibatnya, siapa pun yang mendaftar lebih dulu dengan email
admin akan menjadi site admin. Mitigasi Fase 3: matikan login/registrasi lokal, wajibkan
`email_verified=true`, cocokkan akhiran domain secara persis, dan promosikan admin hanya
lewat identitas OIDC terverifikasi.
**Status Fase 3:** allowlist domain persis + peran kampus (`access/campus_policy.rs`)
sudah ada, dan dicek sebelum provisioning maupun promosi admin. Konfigurasi produksi
(login/registrasi lokal mati, mode tamu mati) ada di `SETUP-GOOGLE.md`.

**H3: pdf.js.** Versi `pdfjs-dist` di lockfile terkena advisory "Arbitrary JavaScript
execution upon opening a malicious PDF" (rentang `>=5.6.83 <6.2.108`). PDF yang diunggah
kolaborator dirender di preview, jadi perlu upgrade.

**M1: Rate limit.** Tidak ada `tower_governor` atau sejenisnya. Endpoint login lokal,
callback OIDC, upload, dan WebSocket tidak dibatasi. Login yang hanya lewat Google
mengurangi risiko brute-force, tapi DoS tetap mungkin. Tambahkan limiter di aplikasi
dan di reverse proxy (Fase 7).

**M2: Origin WebSocket.** Cookie memakai SameSite=Lax, dan browser menganggap semua
`*.itk.ac.id` sebagai *same-site*. Kalau salah satu aplikasi lain di subdomain kampus
kena XSS, aplikasi itu bisa membuka WebSocket ke Naskah FSTI dengan cookie dosen
(cross-site WebSocket hijacking). REST relatif aman karena body JSON memicu preflight
CORS dan server tidak mengaktifkan CORS. **Perbaikan:** validasi `Origin` terhadap
`APP_URL` sebelum upgrade.

**M3: Admin vs privasi.** Query akses tidak memberi bypass ke site admin (bagus), tapi
site admin mengelola organisasi dan anggotanya. Kalau seorang dosen memberi akses proyek
ke organisasi, admin bisa memasukkan dirinya sebagai anggota organisasi itu lalu membaca
isinya. Untuk prinsip "admin tidak bisa membaca isi", aksi ini perlu dibatasi atau minimal
dicatat di audit log dan diberitahukan ke pemilik proyek.

**M4: Default.** `auth_settings` di baseline: `allow_local_login=true`,
`allow_local_registration=true`, `allow_oidc=true`, `anonymous_mode='off'` (bagus).
Semuanya bisa di-override lewat env `AUTH_ALLOW_*` / `AUTH_ANONYMOUS_MODE`. Produksi wajib
memakai `COOKIE_SECURE=true` dan HSTS di proxy (header HSTS belum diset aplikasi).

**M5: Kuota.** Tidak ada konsep kuota di skema maupun kode. Batas yang ada hanya
`MAX_REQUEST_BODY_BYTES` (64 MiB per request). Fitur ini harus dibuat dari nol (Fase 4).

**Lain-lain (rendah):** L1 harus dipaksa mati saat mode produksi (tambahkan guard saat
startup). L2 tidak berarti karena ID proyek UUIDv4. L3: tambahkan PKCE dan ambil klaim
`name`, karena Google tidak mengirim `preferred_username`.

### 2.3 Yang sudah baik
- **IDOR:** scan otomatis pada semua handler HTTP yang menerima `project_id`
  (43 route `/v1/projects/{project_id}/…`, 60 handler). Semuanya memanggil facade
  otorisasi, baik langsung maupun lewat helper (`begin_project_job`, `load_project_copy_source`,
  `project_thumbnail_is_readable`). Tidak ada handler yang lolos tanpa cek, dan ini
  **sudah dibuktikan saat runtime** (§2.4).
- WebSocket: cek izin sebelum upgrade, cek write per mutasi, dan reauthorize saat izin berubah.
- Token sesi, PAT, dan guest disimpan sebagai hash SHA-256. Password memakai Argon2.
  Token OAuth provider dienkripsi.
- Validasi path (`workspace/file_policy.rs`): menolak path absolut, `..`, `.`, `.git`, dan
  NUL, serta menormalisasi `\`.
- ZIP: tidak memakai `ZipArchive::extract`. Entri dibaca manual dengan validasi nama,
  tolak symlink, dan batas ukuran ekspansi.
- Proxy paket Typst: validasi nama dan semver, plus batas ukuran arsip, ukuran file, dan
  jumlah file.
- CSP ketat (`default-src 'self'`, script dengan hash), `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`. AI assistant terisolasi di iframe opaque-origin, memakai kunci
  milik pengguna sendiri (BYOK), dan **mati secara default**.
- Port Compose hanya di-bind ke `127.0.0.1` secara default.
- **Secret di repo:** tidak ditemukan `.env`, private key, atau token di seluruh riwayat
  git. `.env.example` hanya berisi kredensial dev (`minioadmin`, `typst/typst`), yang
  wajib diganti di produksi.

### 2.5 Status perbaikan (13 Des 2026)
Diverifikasi ulang di localhost dengan database bersih setelah ketiga perbaikan:

| Temuan | Verifikasi runtime setelah perbaikan |
|---|---|
| H1 | Upload `text/html` → `/raw` menjadi `application/octet-stream` + `Content-Disposition: attachment` + CSP `sandbox` |
| H2 | Registrasi lokal memakai email di `BOOTSTRAP_ADMIN_EMAILS` **tidak** menjadi site admin (tabel keanggotaan kosong, API admin 403). OIDC tanpa `email_verified=true` ditolak (test unit). |
| M2 | Upgrade WebSocket dan POST dengan `Origin` subdomain lain atau `null` → 403. Same-origin tetap 101/200. GET lintas-origin tidak terpengaruh. |
| Regresi | Uji IDOR 61 operasi tetap 0 bocor. `cargo test`: 265 lulus. `clippy -D warnings` bersih. |

H3: `pdfjs-dist` 6.1.200 → 6.5.438, render PDF unggahan diuji di browser.

Fase 4 (13 Des 2026) menyelesaikan M1 (rate limit login), M3, M4, M5, L1, L3 dan
memitigasi L5. Diverifikasi di localhost: PKCE terkirim (`code_challenge_method=S256`)
dan verifier yang dirusak membuat pertukaran token gagal (401); login lokal ke-21
dalam semenit → 429 + `Retry-After`; log aplikasi tanpa token; uji IDOR 67 operasi
tetap 0 bocor; `cargo test` 301 lulus.

Fase 4 juga menghapus `SESSION_SECRET` yang tak terpakai (L4).

Belum diperbaiki: L2 (oracle 404 vs 403) dan
`cargo update`.

### 2.4 Hasil uji runtime (localhost, 13 Des 2026)
Skenario: akun lokal sintetis **A** (pemilik), **B** (dosen lain), **ADMIN**
(`BOOTSTRAP_ADMIN_EMAILS`, otomatis menjadi site admin), dan anonim. A membuat proyek
Typst "Rahasia A" beserta dokumen, aset, dan revisi. Skrip lalu memanggil **setiap
endpoint di `protocol/openapi.json` yang memuat `{project_id}`** (61 operasi) sebagai
B, ADMIN, dan anonim, memakai ID asli milik A dan body minimal yang di-generate dari
skema.

| Uji | Hasil |
|---|---|
| 61 operasi REST sebagai B / ADMIN / anonim | **0 respons 2xx.** Umumnya 403 untuk B dan ADMIN, 401 untuk anonim. `builds` → 503 dan `exports/pptx` → 404 karena fiturnya mati (tidak ada data yang keluar). |
| Daftar `/v1/projects` milik B dan ADMIN | proyek A **tidak muncul** |
| Pemilik A membaca proyeknya sendiri (sanity) | 200 |
| WebSocket `/v1/realtime/projects/{id}` dengan cookie B | 401 (A: 101) |
| Git smart-HTTP `info/refs` dengan PAT milik B | 403 (PAT A: 200) |
| **H1** upload aset `content_type: text/html` → `/raw` | **terkonfirmasi**: 200, `Content-Type: text/html`, tanpa `Content-Disposition` |
| **M2** upgrade WebSocket dengan `Origin: https://mahasiswa-jahat.myst-tech.com` | **terkonfirmasi**: 101 Switching Protocols |
| Pemakaian memori saat idle | Core ±64 MiB, PostgreSQL ±89 MiB, image Core 825 MB |

Kesimpulan: otorisasi per proyek, termasuk admin, terbukti kuat saat runtime. Dua
celah utama (H1, M2) benar-benar bisa dieksploitasi dan wajib diperbaiki sebelum pilot.
Skrip uji ini akan dijadikan test integrasi permanen di Fase 4.

---

## 3. Kualitas kode

| Aspek | Temuan |
|---|---|
| Test backend | `cargo test --locked`: **255 lulus, 0 gagal** (Rust 1.97, macOS arm64). Test DB/integrasi dijalankan lewat `scripts/ci-checks.sh` dengan PostgreSQL disposable (belum dijalankan). Coverage belum diukur. |
| Test web | 110 file test (Vitest + Playwright e2e, termasuk e2e i18n dan release-resilience) |
| CI | Workflow GitHub Actions lengkap (fmt, clippy `-D warnings`, test, build, cek kontrak) |
| Dokumentasi | Sangat baik: `docs/community/` berisi arsitektur, 9 ADR, operasional, dan referensi API (OpenAPI di-generate) |
| Bagian rapuh | Single-replica. Tidak ada jalur upgrade dari skema lama. Baseline migrasi immutable, jadi kita wajib forward-only. Submodule `typst.ts` di-pin. Frontend memakai `@nvidia-elements/*` sebagai design system, yang membuat rebranding perlu usaha ekstra. |
| Bus factor | **Risiko utama.** Repo dibuat April 2026, 2 kontributor utama (195 + 44 commit), 22 star, 7 fork, 0 issue terbuka. Komunitasnya kecil. |

### 3.1 Dependency
**npm (`web/`)**: 17 advisory (10 high, 3 moderate, 4 low). Yang berdampak saat runtime:
`pdfjs-dist` (H3), `zod`, `katex` (low). Advisory `react-router` hanya berlaku untuk RSC mode,
yang tidak dipakai. Sisanya (`vite`, `vitest`, `postcss`, `undici`, `ws`, `nanoid`,
`source-map-js`) adalah dependency build/dev. `protocol/` punya 3 high, semuanya tooling.

**Cargo** (`cargo audit` 0.23: **35 advisory di backend, 26 di workers**, ditambah 12
peringatan unmaintained/yanked; `cargo update --dry-run` menaikkan 227 crate). Ada advisory pada
`rustls 0.23.41`, `rustls-webpki`, `webpki-roots`, `h2`, `serde_json 1.0.150`, `url`,
`tokio`, `zip 8.6.0`, `rsa` (Marvin, tanpa patch, kemungkinan masuk lewat `sqlx-mysql`
yang tidak dipakai), `libsqlite3-sys`, `libz-sys`, `quinn-proto`, `cookie`, dan `lru`.
Hampir semuanya patch-level dan selesai dengan `cargo update`. Advisory `zip` sebagian
besar ada di `extract()`, yang tidak dipakai TOSS. Crate unmaintained tanpa pengganti:
`chrono`, `pin-utils`, `smallstr`.

---

## 4. Kecocokan dengan kebutuhan Naskah FSTI

| Kebutuhan | Status di TOSS |
|---|---|
| Typst + LaTeX, compile di browser | ✅ ada |
| Editor kolaboratif realtime, presence | ✅ ada |
| Proyek privat, share read/write, share link | ✅ ada (link publik bisa dimatikan; kedaluwarsa guest 30 hari) |
| i18n | ✅ `id` (default) + `en` sudah ditambahkan di Fase 2; `zh-CN` tetap di kode tapi disembunyikan |
| Login OIDC generik (bisa untuk Google) | ⚠️ ada, perlu `email_verified`, allowlist domain, dan mapping role (H2) |
| Bootstrap admin via env | ✅ ada (perlu diperketat, H2) |
| Riwayat versi / revisi + Git | ✅ ada (diff visual perlu dicek di runtime) |
| Template gallery (bawaan, personal, organisasi) | ✅ ada |
| Audit log | ⚠️ ada `audit_events` (47 jenis event, termasuk login, share, file). Belum ada event hapus proyek dan ekspor. |
| Role dosen/staf/mahasiswa + flag mahasiswa buat proyek | ❌ belum ada |
| Kuota penyimpanan | ❌ belum ada |
| Komentar & track changes | ❌ belum ada (tabel `comments` ada tapi kosong fungsinya) |
| Unduh semua data / hapus akun | ❌ belum dicek, kemungkinan belum ada |
| Impor proyek dari ZIP | ❌ hanya ekspor ZIP; impor yang ada hanya PPTX dan Git |
| PDF/A, Zotero, konverter LaTeX→Typst | ❌ belum ada (Fase 2 baru menambah **panel bantuan** padanan LaTeX→Typst, bukan konverter otomatis) |

### 4.1 Kemiripan alur kerja dengan Overleaf (Fase 2, poin 4)

| Di Overleaf | Di Naskah FSTI | Status |
|---|---|---|
| Tiga panel: berkas, editor, PDF | Berkas / Editor / Pratinjau, bisa diubah ukurannya | ✅ bawaan TOSS |
| Recompile | Typst dikompilasi otomatis saat mengetik (tidak perlu tombol) | ✅ |
| Log error dengan lompat ke baris | Panel diagnostik dengan tombol Go | ✅ |
| Klik PDF ↔ sumber (SyncTeX) | Klik pratinjau ↔ sumber | ✅ |
| Unduh PDF / sumber ZIP | Ada di toolbar pratinjau dan Pengaturan | ✅ |
| Share, akses baca/tulis, link | Pengaturan → Akses | ✅ |
| History | Panel Revisi + snapshot | ✅ |
| `Ctrl+/` komentar, `Ctrl+F` cari-ganti, `Ctrl+S` | Keymap CodeMirror (dicatat di Bantuan → Pintasan) | ✅ |
| Galeri template | Galeri | ✅ (template fakultas di Fase 5) |
| Word count | — | ❌ kandidat Fase 6 (hitung dari hasil kompilasi, bukan dari sumber) |
| Komentar & track changes | — | ❌ Fase 6 |
| Spell check | — | ❌ Fase 6 |

Branding tidak memakai nama, logo, maupun warna Overleaf: aksen `#1E7F5C` dan logo "N" orisinal.

---

## 5. Rekomendasi

**TOSS layak dijadikan fondasi, dengan syarat.** Alasannya:

1. **Arsitektur otorisasinya benar sejak desain.** Ada facade tunggal, tidak ada bypass
   admin, WebSocket di-reauthorize, dan token di-hash. Ini bagian yang paling mahal untuk
   diperbaiki belakangan, dan TOSS sudah mengerjakannya dengan baik.
2. Compile Typst di browser menghilangkan sebagian besar risiko sandbox server-side.
3. Sebagian besar kebutuhan Fase 2–4 tinggal *menambah* (locale `id`, mapping domain
   ke role, kuota), bukan merombak.
4. Kualitas engineering tinggi: test, CI, ADR, dan dokumentasi.

**Syarat sebelum pilot dosen:**
- Perbaiki H1, H2, H3, dan M2.
- Jalankan `cargo update` dan update `pdfjs-dist`.
- Siapkan konfigurasi produksi: login lokal mati, `COOKIE_SECURE=true`, rate limit di proxy.

**Risiko yang diterima:** komunitas upstream kecil. Strateginya, fork dijaga tetap dekat
dengan upstream (kustomisasi lewat `distributions/` dan i18n), perbaikan keamanan
dikirim balik ke upstream, dan kita siap merawat sendiri kalau upstream berhenti.

**Tentang Collabst (dicek 13 Des 2026): tidak layak sebagai alternatif saat ini.**
Meskipun lebih populer (444 star), README-nya menyatakan *"This repo is under
maintainance and is not currently functional"*, dan secara eksplisit menyarankan
*"using Collabst only in environments where all users are trusted"*. Commit terakhir
"REFACTOR & REDESIGN IN PROGRESS" bertanggal Juni 2026, dan basis kodenya kecil
(±27 file TS, 70 file Python). Model "semua pengguna dipercaya" bertentangan dengan
syarat privasi antar-dosen. Keputusan: **lanjut dengan TOSS**, dan Collabst ditinjau
ulang hanya kalau TOSS ditinggalkan upstream.

---

## 6. Belum dikerjakan / pertanyaan terbuka
1. ~~Uji runtime~~ selesai lewat API (§2.4) dan manual di browser (13 Des 2026): login,
   buat proyek, editor 3 panel, compile/preview Typst (daftar isi, heading bernomor,
   rumus + referensi, tabel + caption, blok kode, `lang: "id"`), dan panel error
   dengan lokasi baris + tombol Go. Sinkronisasi realtime dua tab belum diuji.
2. ~~`cargo audit`, `cargo test`~~ selesai. Sisa: `scripts/ci-checks.sh` (test integrasi
   dengan DB), `npm test` web, dan pengukuran coverage.
3. ~~Satu tenant Google Workspace?~~ Jawaban: kemungkinan besar **ya**, satu tenant.
   Consent screen "Internal" bisa dipakai. Ini akan dikonfirmasi saat membuat OAuth
   Client di Fase 3. Allowlist akhiran domain tetap dicek di backend.

---

## 7. Konteks deploy: Server FSTI (Dokploy)

Target produksi adalah panel Dokploy Server FSTI (`dokploy-fsti.myst-tech.com`, lihat
*Panduan Pengguna Server FSTI* v1.2), bukan VPS Ubuntu yang dikelola manual. Dampaknya:

| Ketentuan server | Dampak ke Naskah FSTI |
|---|---|
| Domain `<nama>-<app>.myst-tech.com` dengan HTTPS otomatis (Traefik) | Domain produksi misalnya `aidil-naskah.myst-tech.com`. Set `COOKIE_SECURE=true`. HTTPS di tab Domains tetap dinonaktifkan sesuai panduan. |
| **Semua aplikasi mahasiswa ada di `*.myst-tech.com`** | Browser menganggap semua subdomain itu *same-site* dengan Naskah FSTI, jadi aplikasi mahasiswa mana pun bisa (1) membuka WebSocket ber-cookie (M2) dan (2) menanam cookie `Domain=.myst-tech.com`, misalnya untuk login CSRF atau session fixation. **M2 dinaikkan menjadi Tinggi.** Perbaikannya: cek `Origin`, ganti nama cookie dengan prefix `__Host-` (tidak bisa ditimpa subdomain lain), dan pertimbangkan domain khusus di luar `myst-tech.com` untuk produksi. |
| 1 CPU / 1 GB RAM per aplikasi | Cukup untuk Core saat runtime, tapi **tidak cukup untuk build Rust + web** (ratusan crate dan WASM). Build image dipindah ke GitHub Actions → `ghcr.io/<akun>/naskah-fsti`, lalu Dokploy deploy dari sumber **Docker image**. |
| Repo/image harus publik (privat perlu pengaturan admin) | Sejalan dengan AGPL. Pastikan tidak ada secret di repo (sudah dicek, §2.3). |
| Tanpa `privileged`, `ports`, bind mount, mount folder host | **Worker LaTeX native tidak bisa dijalankan** (butuh profil AppArmor host + `seccomp=unconfined`). Fitur "Build PDF in background" dikeluarkan dari scope. Preview LaTeX di browser (BusyTeX) tetap jalan. |
| Database lewat Create Service > Database, tanpa port eksternal | PostgreSQL 16 dari Dokploy, lalu `DATABASE_URL` diisi dari Internal Connection URL. |
| File persisten lewat Volume Mount | Volume `/data` untuk Core (riwayat Git di `/data/git`). MinIO opsional: tahap awal **tanpa MinIO** supaya hemat resource. Penyimpanan aset saat `S3_BUCKET` kosong masih perlu diverifikasi di uji runtime. |
| Monitoring/log dari panel | Fase 7 (Caddy, firewall, fail2ban, Uptime Kuma) sebagian besar sudah ditangani Dokploy dan admin server. Fase 7 perlu ditulis ulang menjadi: workflow build image, konfigurasi Dokploy, backup DB + volume, dan rate limit di aplikasi. |
