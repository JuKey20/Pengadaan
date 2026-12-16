# Catatan Keputusan Arsitektur (`DECISIONS.md`)

> **Tujuan (ADR Ringkas):** Merekam **mengapa** keputusan teknis besar diambil serta alternatif yang ditolak, agar engineer dan AI agent tidak memperdebatkan ulang atau membatalkan keputusan yang sudah terkunci. Jangan hapus ADR lama; jika keputusan berubah, buat ADR baru yang menandai ADR lama sebagai `Superseded`.

---

## ADR-011: Tur Spotlight Interaktif On-Demand via `driver.js` (100% Lazy-Loaded)

- **Tanggal:** 2026-12-16 | **Status:** Accepted
- **Konteks:** Selain Panduan Penggunaan slideshow (`/guide`) untuk pemahaman end-to-end, pengguna baru dan pengunjung Mode Demo membutuhkan panduan visual langsung di atas elemen UI nyata tanpa mengganggu pekerja harian lewat pop-up otomatis dan tanpa membebani bundle awal halaman publik.
- **Keputusan:** Memasang `driver.js` (~5 KB gzipped, zero dependency) yang hanya dimuat via dynamic `import('driver.js')` saat dipicu secara sadar (_on-demand_) lewat menu `?` di header, tombol _Mulai Tur_ di banner Demo, atau jembatan `?tour=1` dari `/guide`. Tur dipecah menjadi 4 tur kontekstual pendek (4–5 langkah) berbasis atribut `data-tour` dengan filter visibilitas elemen otomatis (aman untuk mobile `375px` & role terbatas) serta tema popover kustom _Warm Editorial Ledger v2.0_ (Light & Dark).
- **Alternatif Ditolak:** Auto-popup paksa setiap kali login (mengganggu penggunaan harian), tur tunggal lintas banyak rute Inertia (rapuh saat DOM belum mount atau role terbatas), dan pustaka tur React besar ber-dependency Popper/Floating-UI.

## ADR-010: Refaktor Sistem Desain `DESIGN.md` v2.0 (_Warm Editorial Ledger_ + Tri-Stack Self-Hosted Fonts + Tactile Craft)

- **Tanggal:** 2026-12-16 | **Status:** Accepted _(menyempurnakan ADR-002)_
- **Konteks:** Tampilan v1.0 memakai palet dingin (`#0B1120` slate biru + flat emerald) dan satu font (`Instrument Sans`), dengan sidebar 15 tautan datar, eyebrow pill di atas H1, serta pratinjau landing statis sehingga terasa kaku seperti template AI generik.
- **Keputusan:** Meningkatkan identitas visual ke **Warm Editorial Ledger v2.0** (`#FAF8F4` Light / `#111315` Dark + Deep Botanical Pine `#0F6B54` / `#22B892` + Warm Amber `#B45309` / `#F59E0B` + Sidebar `#141D1B`), memuat tri-stack font self-hosted via `laravel-vite-plugin/fonts` (`Newsreader` display + `Plus Jakarta Sans` UI + `JetBrains Mono` ledger), menerapkan tactile press (`active:scale-[0.97]`), hover device guard `@media (hover: hover) and (pointer: fine)`, opt-in `@media (prefers-reduced-motion: no-preference)`, `<meta name="color-scheme" content="light dark">`, sidebar 4 grup, serta _Live Ledger Playground_ interaktif di Landing Page.
- **Alternatif Ditolak:** Memasang pustaka animasi JS berat (Framer Motion/GSAP) pada landing/workspace sederhana atau memuat font dari CDN eksternal saat runtime (menambah dependensi jaringan & risiko privasi).

## ADR-009: Dual Payment Gateway Zero-Dependency (`Http` Client Native + HMAC Webhooks + Sandbox Lokal)

- **Tanggal:** 2026-12-16 | **Status:** Accepted
- **Konteks:** Tahap 6 membutuhkan pembayaran dual-currency (Midtrans IDR QRIS/VA untuk pasar Indonesia dan Lemon Squeezy USD Card/PayPal untuk pasar global) yang bisa diverifikasi webhook-nya secara aman di produksi sekaligus langsung diuji di lokal tanpa memasang SDK pihak ketiga yang berat atau kadaluarsa.
- **Keputusan:** Menggunakan Laravel `Http` client native di `BillingGatewayService` untuk Midtrans Snap API dan Lemon Squeezy Checkout API, memverifikasi webhook dengan `hash_equals()` (`SHA-512` untuk Midtrans, `HMAC-SHA256` untuk Lemon Squeezy), serta menyediakan aktivasi mode Sandbox otomatis ketika API key produksi belum dikonfigurasi di `.env`.
- **Alternatif Ditolak:** Memasang dua SDK PHP eksternal terpisah (`midtrans/midtrans-php` + wrapper pihak ketiga Lemon Squeezy) yang rentan konflik versi PHP 8.4 dan memperbesar permukaan dependency.

## ADR-008: Async Layout Preloading di `resolve()` + HMR Root Registry untuk Inertia v3 SSR (Menyempurnakan ADR-004)

- **Tanggal:** 2026-12-16 | **Status:** Accepted
- **Konteks:** `ADR-004` sebelumnya membungkus layout dengan `React.lazy()` + `<Suspense>` di `resources/js/app.tsx`, namun karena `config/inertia.php` mengaktifkan SSR (`@inertiajs/vite` + `renderToString` sinkron), `React.lazy()` pada root layout menyebabkan hydration mismatch fatal dan blank screen (`ERR-006`).
- **Keputusan:** Pertahankan Inertia SSR tetap aktif (SEO maksimal untuk Landing Page & TTFB cepat) dan ganti `React.lazy()` root layout dengan **Async Layout Preloading di dalam `resolve(name)`** (`await Promise.all([pageLoader(), loadAppLayout()])`), digabungkan dengan `setup()` SSR/Client identik, `WeakMap` Root Registry lintas-HMR, dan `AppErrorBoundary`. Halaman publik (`welcome`, `onboarding/*`, `public/*`) tetap tidak mengimpor `AppLayout` (0 KB overhead).
- **Alternatif Ditolak:** Mematikan SSR global (mengorbankan SEO halaman publik) atau mengimpor seluruh layout secara statis eager di `app.tsx` (membebani bundle halaman publik).

## ADR-007: Recharts Terisolasi di Lazy Chunk + Export Akuntansi Zero-Dependency (CSV BOM & Excel XML)

- **Tanggal:** 2026-12-16 | **Status:** Accepted
- **Konteks:** Dasbor eksekutif membutuhkan grafik analitik interaktif (Tren Belanja 6 Bulan & Top 5 Vendor) dan modul Export Akuntansi membutuhkan format siap buka di Excel untuk Accurate, Mekari Jurnal, Xero, dan QuickBooks tanpa membengkakkan bundle halaman publik maupun konsumsi RAM server PHP.
- **Keputusan:** Memasang `recharts` namun mengisolasinya 100% di komponen `dashboard-analytics-charts.tsx` yang hanya dimuat via `React.lazy()` + `<Suspense>` bersama `Inertia::defer('analytics')` di `/dashboard`. Di sisi backend, ekspor akuntansi dibangun zero-dependency via PHP streaming (`UTF-8 BOM CSV` + `Excel SpreadsheetML XML .xls`) dengan proteksi anti-CSV Formula Injection.
- **Alternatif Ditolak:** Mengimpor Recharts secara eager di bundle utama (menambah beban halaman publik/auth) dan memasang `phpspreadsheet` (berat untuk RAM server & tidak dibutuhkan untuk ekspor tabel ledger datar).

## ADR-006: PDF PO Berlogo via `barryvdh/laravel-dompdf` + QR Lokal via `bacon/bacon-qr-code`

- **Tanggal:** 2026-12-15 | **Status:** Accepted
- **Konteks:** Fitur F-10 membutuhkan file binary `.pdf` resmi Pesanan Pembelian (PO) bilingual dengan logo perusahaan dan QR Code verifikasi yang dapat diunduh maupun dilampirkan langsung ke email vendor tanpa bergantung pada headless Chromium atau API eksternal.
- **Keputusan:** Memasang `barryvdh/laravel-dompdf` (murni PHP), merender logo dari varian `.png` yang sudah disiapkan `ImageOptimizationService` sebagai base64 data URI, serta menggunakan `bacon/bacon-qr-code` (sudah tersedia di `vendor/` dari Fortify) sebagai QR SVG base64 lokal.
- **Alternatif Ditolak:** Headless Chrome/Browsershot (berat di server produksi/Windows), HTML print-only (tidak menghasilkan file `.pdf` lampiran email), dan API QR eksternal (risiko privasi & kegagalan jaringan).

## ADR-005: Sistem Memori Rekayasa 4 File & Pengingat Non-Blocking Pre-Commit

- **Tanggal:** 2026-12-15 | **Status:** Accepted
- **Konteks:** AI coding agent kehilangan memori antar sesi sehingga rawan membuat helper/komponen duplikat dan mengulangi error yang pernah terjadi. Namun menaruh seluruh log kronologis dan inventaris di satu file raksasa justru memicu _context flooding_.
- **Keputusan:** Memisahkan memori rekayasa ke 4 file terarah di `docs/` (`CODEBASE_MAP.md` in-place `< 200` baris, `CHANGELOG.md` kronologis, `ERROR_LOG.md` kartu insiden terstruktur, `DECISIONS.md` ADR ringkas) + aturan Pre-Flight/Post-Flight di `AGENTS.md` + peringatan non-blocking di `.githooks/pre-commit`.
- **Alternatif Ditolak:** Hard block `pre-commit` (menghambat hotfix/commit cepat) dan 1 file catatan gabungan tanpa struktur (cepat membengkak dan sulit dipindai AI).

## ADR-004: Lazy Loading 4-Lapis di Frontend vs Anti-Lazy-Loading Eloquent di Backend

- **Tanggal:** 2026-12-15 | **Status:** Accepted
- **Konteks:** Halaman publik perlu bundle awal kecil (`< 150 KB` gzipped) dan Core Web Vitals ketat, sementara backend rawan N+1 query pada tabel transaksi multi-relasi.
- **Keputusan:** Terapkan Lazy Loading 4-Lapis di Frontend (Inertia page splitting + lazy layouts di `resources/js/app.tsx`, `React.lazy`, `Inertia::defer()`, dan `OptimizedImage` dengan pengecualian wajib LCP `priority` tanpa `loading="lazy"`), sambil tetap mempertahankan `Model::shouldBeStrict()` (`preventLazyLoading`) pada Eloquent di Backend.
- **Alternatif Ditolak:** Eager import seluruh layout di `app.tsx` (membebani halaman publik +78.9 kB) atau memakai `loading="lazy"` pada seluruh gambar termasuk hero LCP (merusak skor LCP).

## ADR-003: Optimasi Upload Gambar Berbasis PHP 8.4 GD Native + Pre-Kompresi Browser + Private Disk

- **Tanggal:** 2026-12-15 | **Status:** Accepted
- **Konteks:** Aplikasi menerima logo PO dan dokumen audit sensitif (Surat Jalan GRN, Invoice Foto, Bukti Transfer) hingga 25 MB total/transaksi dari kamera HP. Mengizinkan decode foto mentah raksasa langsung di PHP berisiko OOM/Pixel Flood, sedangkan menyimpannya di disk publik berisiko kebocoran data lintas tenant.
- **Keputusan:** Kombinasikan pre-kompresi Canvas → WebP di browser (`image-compressor.ts`) dengan `ImageOptimizationService` berbasis **PHP 8.4 GD Native** (0 dependency eksternal), batas server 5 MB/gambar & maks. `6000×6000` px, tolak SVG, auto-orientasi EXIF lalu re-encode WebP (strip EXIF/GPS), preset ukuran per fungsi (`Logo` WebP+PNG, `Document` Display 1600px + Thumb 400px, `Thumbnail` 512px), dan simpan di private disk `local` di balik `TenantContext`.
- **Alternatif Ditolak:** Memasang paket pihak ketiga berat (`intervention/image-laravel`) saat GD Native PHP 8.4 sudah menyediakan WebP/PNG/EXIF lengkap, atau menaruh file bisnis di `public/storage`.

## ADR-002: Identitas Visual Mandiri `DESIGN.md` & `antislop` Mode `during`

- **Tanggal:** 2026-12-15 | **Status:** Accepted
- **Konteks:** PRD v2.1 sebelumnya menyebut referensi produk kompetitor (_Ramp, Stripe Dashboard, Linear_) yang bertabrakan dengan aturan `antislop` R-30 (_Do Not Clone Popular Products_) dan belum memisahkan file `DESIGN.md`.
- **Keputusan:** Memisahkan arah desain resmi **Swiss Editorial Ledger + Trust Ledger (60/30/10)** ke `DESIGN.md` secara independen tanpa referensi kloning produk lain, mengunci `antislop` Mode `during`, dan mewajibkan `modern-web-guidance` (Baseline Widely Available + progressive enhancement) untuk seluruh pekerjaan HTML/CSS/Client JS.
- **Alternatif Ditolak:** Mode `after` (lebih mahal memperbaiki slop setelah UI selesai) dan membiarkan arah visual bercampur di PRD tanpa `DESIGN.md`.

## ADR-001: Batas Nama Tabel & Kolom Buatan Proyek ≤ 12 Karakter

- **Tanggal:** 2026-12-13 | **Status:** Accepted
- **Konteks:** Diperlukan skema database yang ringkas, konsisten, bebas konflik migration, dan tidak merusak autentikasi bawaan Laravel 13 & Fortify.
- **Keputusan:** Seluruh 23 tabel dan kolom buatan proyek wajib ≤ 12 karakter (dijaga otomatis oleh `SchemaNamingConventionTest`), sementara 5 tabel bawaan (`users`, `cache`, `jobs`, `passkeys`, `two_factor`) dipertahankan utuh.
- **Alternatif Ditolak:** Nama tabel/kolom panjang tidak seragam tanpa test otomatis.
