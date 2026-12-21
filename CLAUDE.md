# CLAUDE.md – Naskah FSTI

## Konteks
Platform penulisan dokumen Typst (dan LaTeX) self-hosted untuk dosen satu fakultas.
Fork dari TOSS (AGPL-3.0, upstream: https://github.com/gzz2000/TOSS, remote `upstream`).
Bahasa UI: Indonesia (default) + Inggris.

Baca juga `AGENTS.md` (aturan arsitektur upstream: bounded context backend, migrasi
immutable, protokol/OpenAPI, submodule typst.ts) dan `AUDIT.md` (hasil audit Fase 1).
Kalau ada konflik, file ini yang menang untuk keputusan produk Naskah FSTI.

## Prinsip wajib
- Privasi: setiap proyek PRIVAT secara default. Akses hanya ke pemilik + yang diundang.
  Admin fakultas TIDAK bisa membaca isi dokumen dosen (hanya metadata & kuota).
- Semua pengecekan izin dilakukan di backend (jangan percaya frontend). Endpoint proyek
  wajib lewat facade `access::ensure_project_access` / `ensure_project_role`.
- Kompilasi server-side wajib ter-sandbox: tidak boleh membaca file di luar folder proyek.
- 100% gratis: hanya pakai software open source/self-hosted. Jangan tambahkan
  layanan SaaS berbayar (auth, email, storage, monitoring).
- UI meniru alur kerja Overleaf agar familiar, tapi branding tetap milik Naskah FSTI
  (jangan pakai nama, logo, atau warna Overleaf).
- Jangan pernah commit secret (.env). Gunakan .env.example.
- Setiap fitur baru: sertakan migrasi DB (forward-only, jangan ubah migrasi lama), test,
  dan update dokumentasi.
- Minimalkan divergensi dari upstream: ubah lewat konfigurasi distribusi
  (`distributions/`) dan i18n bila bisa, agar update TOSS mudah di-merge.

## Stack
Rust 1.97/Axum (backend), PostgreSQL 16, MinIO, React + CodeMirror + Yjs, Docker Compose.
Node 24 (`.nvmrc`, via mise).

## Deploy (Server FSTI, panel Dokploy)
- Panel: https://dokploy-fsti.myst-tech.com. Naskah FSTI di `naskah-fsti.myst-tech.com`
  (tanpa awalan nama, keputusan Aidil sebagai admin server; aplikasi lain tetap `aidil-<nama>`)
  (HTTPS otomatis; tab Domains: HTTPS nonaktif, Container Port 8080).
- Batas: 1 CPU / 1 GB RAM per service. Tanpa privileged, `ports`, bind mount, atau
  mount folder host. Penyimpanan hanya lewat Volume Mount (`/data`).
- Image dibuild di GitHub Actions → GHCR. Dokploy deploy dari sumber Docker image
  (build Rust di server tidak muat dalam 1 GB). Workflow: `.github/workflows/naskah-image.yml`;
  langkah panel dan kerangka Environment: `DEPLOY-DOKPLOY.md`, `deploy/dokploy.env.example`.
- PostgreSQL dari Dokploy (internal URL, tanpa port eksternal). Worker LaTeX native
  tidak didukung server ini, jadi jangan diaktifkan.
- `*.myst-tech.com` dipakai bersama aplikasi mahasiswa: cookie wajib `__Host-` +
  Secure, dan WebSocket/REST wajib cek `Origin`.

## Perintah
- Docker lokal: Colima (`colima start` / `colima stop`). Rust via rustup (Homebrew).
- Dev: `cp .env.example .env && docker compose -f compose.build.yaml up --build` (app di localhost:8080).
  Image MinIO sudah tidak ada di Docker Hub: kosongkan `S3_BUCKET` di `.env` dan
  matikan service minio/minio-init (lihat AUDIT.md O1) sampai compose diperbaiki.
- Test backend: `cd backend && cargo test --locked`
- Lint backend: `cd backend && cargo fmt --all -- --check && cargo clippy --locked --all-targets -- -D warnings`
- Web: `cd web && npm run lint && npm test && npm run build`
- Semua (butuh PostgreSQL disposable): `scripts/ci-checks.sh`
- Dokumentasi: `node scripts/check-docs.mjs`
