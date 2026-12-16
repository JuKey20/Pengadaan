# Catatan Perubahan Proyek (`CHANGELOG.md`)

> **Aturan Pencatatan:** Setiap perubahan kode, modul, fitur, skema, performa, atau konfigurasi **wajib** ditambahkan di bagian paling atas (1–3 bullet ringkas + file kunci). Jika file melampaui ~400 baris, arsipkan entri lama ke `docs/archive/CHANGELOG-YYYY.md` agar konteks tetap ramping.

## [2026-12-16] Feat (Panduan): Tambah Tur Spotlight Interaktif driver.js (Lazy-Loaded, 4 Halaman Kunci)

- Memasang `driver.js` (~5 KB gzipped) secara 100% lazy-loaded melalui `resources/js/lib/product-tour.ts` + definisi langkah bilingual terpisah di `resources/js/data/product-tour-steps.ts` (4 tur kontekstual: `/dashboard`, `/purchase-requests/create`, `/invoices/{ulid}`, `/reports/export`) serta tema popover _Warm Editorial Ledger v2.0_ (Light & Dark) di `resources/css/app.css`.
- Mengubah tombol `?` di `AppSidebarHeader` menjadi menu bantuan (_Mulai Tur Halaman Ini_ + _Buka Panduan Lengkap_), menambahkan tombol _Mulai Tur_ pada `WorkspaceStatusBanner` (Mode Demo), jembatan `?tour=1` otomatis dari slide `/guide`, atribut `data-tour` stabil di 4 halaman target + `AppSidebar`, serta mencatat `ADR-011`.

## [2026-12-16] Feat (Panduan): Tambah Fitur Panduan Penggunaan Interaktif (Slideshow per Role & Mockup Hotspot)

- Menambahkan rute `GET /guide` (`UserGuideController`, terbuka untuk seluruh 5 role termasuk pada _Mode Baca Saja_), menu **Panduan Penggunaan** di `AppSidebar`, shortcut `?` di `AppSidebarHeader`, serta tes `UserGuideTest` (7 skenario akses role & read-only).
- Memisahkan data konten bilingual (`ID`/`EN`) ke `resources/js/data/user-guide-content.ts` (5 tab: Alur Umum, Pemilik & Admin, Pemohon, Penyetuju, Keuangan; 22 slide) dan membangun komponen `GuideFlowDiagram`, `GuideUiMockup` (pin hotspot interaktif), `GuideSlideshow` (scroll-snap swipe native, keyboard panah, progress bar & dots aksesibel), serta halaman `resources/js/pages/guide/index.tsx` dengan pelacakan progres `localStorage` SSR-safe.

## [2026-12-16] Style (Tema & UI): Rombak DESIGN.md v2.0 (Warm Editorial Ledger), Tipografi Tri-Stack, Sidebar Terkelompok & Playground Interaktif

- Merombak `DESIGN.md` ke **v2.0 (_Warm Editorial Ledger_)** beserta `.agents/rules/ui-swiss-ledger.md` dan `ADR-010`: mengganti palet biru-slate dingin dengan kanvas kertas hangat (`#FAF8F4` Light / `#111315` Dark), aksen Deep Botanical Pine (`#0F6B54` / `#22B892`) + Warm Amber (`#B45309` / `#F59E0B`), sidebar hijau-arang `#141D1B`, serta tipografi tri-stack self-hosted via Bunny Fonts (`Newsreader` + `Plus Jakarta Sans` + `JetBrains Mono`) di `vite.config.ts`.
- Menambahkan token gerak & tactile craft (`emil-design-eng` + `modern-web-guidance/motion` & `dark-mode`) di `resources/css/app.css`, `resources/views/app.blade.php` (`<meta name="color-scheme">`), `button.tsx` (`active:scale-[0.97]`), `card.tsx`, `dialog.tsx`, `status-badge.tsx`, `budget-progress-bar.tsx`, `page-header.tsx`, serta komponen `ThemeToggle` SSR-safe.
- Mengelompokkan 15 menu `AppSidebar` & `NavMain` ke 4 grup operasional dengan badge angka pending, membangun ulang `welcome.tsx` (tanpa eyebrow pill, _Live Ledger Playground_ interaktif Guardrail Anggaran + 3-Way Match, matriks perbandingan, garis waktu bernomor editorial `01`–`04`, paket asimetris), serta meningkatkan hierarki `dashboard.tsx`, `dashboard-analytics-charts.tsx`, `billing/index.tsx`, dan `auth-simple-layout.tsx`.

## [2026-12-16] Feat (Launch & Billing): Selesaikan Tahap 6 (Landing Page Bilingual, Demo 1-Klik, Kuota Read-Only & Dual Payment Gateway)

- Membangun `SubscriptionGuardService` (kuota `max_users`, `max_depts`, `max_pos`/bulan + Mode Read-Only pasca Trial 14 hari), `BillingGatewayService` (Midtrans Snap IDR + Lemon Squeezy USD + HMAC SHA-512/SHA-256 + Sandbox lokal), middleware `EnsureWorkspaceWritable` (`writable`), serta controller `LandingController`, `DemoLoginController`, `BillingController`, dan `BillingWebhookController`.
- Merancang ulang `welcome.tsx` menjadi Landing Page Bilingual (_Swiss Editorial Ledger + Trust Ledger_), menambahkan `WorkspaceStatusBanner` (Demo Role Switcher + peringatan Read-Only), halaman `/billing`, menu Billing di Sidebar, serta 3 suite Pest (`LandingAndDemoLoginTest`, `QuotaAndReadOnlyTest`, `BillingCheckoutAndWebhookTest`) dan `ADR-009`.

## [2026-12-16] Fix (UI & SSR): Perbaiki SSR Hydration Blank Screen, Double Root, Recharts & PRD v2.4

- Mengganti `React.lazy()` root layout di `resources/js/app.tsx` dengan Async Layout Preloading di `resolve(name)` + HMR Root Registry (`WeakMap`) + `AppErrorBoundary` untuk menyelesaikan crash hydration mismatch (`ERR-006` / `ADR-008`).
- Memperbaiki warning Recharts `width(0) height(0)` di `dashboard-analytics-charts.tsx` (`height={288}`, `minWidth={0}`, `initialDimension`), hydration `Toaster` di `sonner.tsx`, dan pergeseran timezone tanggal default di `budgets/index.tsx` (`Date.UTC`).
- Menaikkan `docs/PRD.md` ke **v2.4** (Bagian 7.9: Standar Wajib Cek Ulang & Verifikasi 6-Pilar termasuk `build:ssr` & uji browser nyata `0` console error) dan menyinkronkan ke `AGENTS.md`, `.agents/rules/`, `.cursorrules`, `.cursor/rules/`, dan `.grok/rules/`.

## [2026-12-16] Feat (Dasbor, Audit & Export): Selesaikan Tahap 5 (Analitik Recharts Lazy, Log Audit Permanen & Export Akuntansi)

- Membangun `DashboardAnalyticsService` + pembaruan `DashboardController` memakai `Inertia::defer('analytics')`, `AccountingExportFormat` (Accurate, Mekari Jurnal, Xero, QuickBooks), `AccountingExportService` (zero-dependency CSV UTF-8 BOM + Excel `.xls` SpreadsheetML dengan sanitasi anti-CSV Formula Injection), `AuditLogController` (Owner/Admin only), dan `AccountingExportController` (Owner/Admin/Finance).
- Memasang `recharts` secara terisolasi di chunk lazy `dashboard-analytics-charts.tsx` (`React.lazy` + `<Suspense>`), memperbarui `dashboard.tsx` & `AppSidebar`, serta membangun halaman `audit-logs/index.tsx` (filter + diff JSON `old_json` vs `new_json`) dan `reports/export.tsx` (pratinjau & unduh 1-klik).
- Menambahkan 3 suite Pest (`DashboardAnalyticsTest`, `AuditLogIndexTest`, `AccountingExportTest`) dan mencatat `ADR-007` di `docs/DECISIONS.md`.

## [2026-12-16] Feat (GRN & Match): Selesaikan Tahap 4 (GRN, Konfirmasi Jasa, 3-Way/2-Way Match & Pembayaran)

- Membangun mesin pencocokan & pembayaran otomatis: `InvoiceMatchService` (3-Way untuk Barang, 2-Way untuk Jasa, toleransi `orgs.tol_pct`), `GoodsReceiptService` (GRN parsial/penuh anti over-delivery, konfirmasi jasa, auto-close PO + invalidasi vendor magic link), `InvoiceManagementService` (invoice manual Finance, override selisih ber-audit log, kontrol `Scheduled`/`Paid` terkunci hingga `Matched`/`OverrideApproved`), serta helper `ImageOptimizationService::storeDocumentOrPdf()`.
- Menambahkan controller, FormRequest, dan endpoint media privat: `GoodsReceiptController`, `VendorInvoiceController`, `StoreGoodsReceiptRequest`, `ConfirmServiceCompletionRequest`, `StoreManualInvoiceRequest`, `OverrideInvoiceRequest`, `UpdateInvoicePaymentRequest`, serta `MediaController::grnFile` & `paymentProof`.
- Membangun UI bilingual (`goods-receipts/index`, `invoices/index`, `invoices/show`, pembaruan `purchase-orders/show` & `AppSidebar`) beserta 2 suite Pest baru (`GoodsReceiptAndMatchingTest`, `InvoiceOverrideAndPaymentTest`) dan pembaruan `VendorPortalTest`.

## [2026-12-15] Feat (PO & Vendor): Selesaikan Tahap 3 (Konversi PO, PDF Berlogo QR & Portal Vendor Tanpa Login)

- Memasang `barryvdh/laravel-dompdf` dan memanfaatkan `bacon/bacon-qr-code` (sudah tersedia) untuk `PurchaseOrderPdfService` + template bilingual `resources/views/pdf/purchase-order.blade.php` dengan logo PNG base64 dari private disk dan QR verifikasi.
- Membangun `PurchaseOrderService`, `VendorNotificationService` (Email berlampiran PDF + WA adapter), `PurchaseOrderController`, `VendorPortalController`, `MediaController::invoiceFile`, hook auto-PO di `PurchaseRequestService`, serta token multi-use 30 hari di `MagicLinkService`.
- Membangun UI `purchase-orders/index|show`, `public/vendor-po` (mobile-first `375px` dengan pre-kompresi foto invoice `image-compressor.ts` + upload PDF), menu Sidebar PO, tautan PO di `purchase-requests/show`, serta 2 suite Pest (`PurchaseOrderFlowTest`, `VendorPortalTest`).

## [2026-12-15] Feat (PR & Approval): Selesaikan Tahap 2 (PR Hybrid, Persetujuan 1-Klik & Akun Superadmin)

- Menambahkan `database/seeders/SuperAdminSeeder.php` (akun Owner terverifikasi default `superadmin@pengadaan.local` / `Admin12345!`, idempotent, configurable via `.env`) dan mendaftarkannya di `DatabaseSeeder.php`.
- Membangun domain backend Tahap 2: `App\Support\SequenceService`, `ApprovalEngineService` (anti self-approval + fallback Owner), `MagicLinkService` (SHA-256, 72 jam, 1× pakai), `ApprovalNotificationService` (Email, WhatsApp `log`/`fonnte`/`meta_cloud`, Slack Webhook), `PurchaseRequestService`, serta controller & FormRequest (`PurchaseRequestController`, `ApprovalInboxController`, `MagicApprovalController`, `StorePurchaseRequestRequest`, `DecideApprovalRequest`).
- Membangun antarmuka Tahap 2 bilingual (`purchase-requests/index|form|show`, `approvals/index`, `public/magic-approval` mobile-first `375px`, badge antrean aktif di `AppSidebar`), plus 3 suite Pest (`SuperAdminSeederTest`, `PurchaseRequestFlowTest`, `ApprovalAndMagicLinkTest`).

## [2026-12-15] Docs/Chore (PRD & Rules): PRD v2.3 & Sistem Memori Rekayasa Proyek

- Memutakhirkan `docs/PRD.md` ke **v2.3** (Bagian 7.8: Standar Pencatatan Perubahan, Log Error, Peta Codebase & ADR) dan menyinkronkan protokol _Pre-Flight / Post-Flight_ ke `AGENTS.md`, `.agents/rules/engineering-standards.md`, `.cursorrules`, `.cursor/rules/`, serta `.grok/rules/`.
- Membuat 4 file memori rekayasa terisi data awal nyata: `docs/CODEBASE_MAP.md`, `docs/CHANGELOG.md`, `docs/ERROR_LOG.md`, dan `docs/DECISIONS.md`.
- Menambahkan pengingat non-blocking `.githooks/pre-commit` + `scripts/check-docs-sync.php` + `App\Support\DocsSyncAdvisor` beserta unit test `tests/Unit/DocsSyncAdvisorTest.php`.

## [2026-12-15] Feat/Perf (Pengaturan & UI): PRD v2.2, DESIGN.md, Pipeline Media Aman & Lazy Layout

- Membuat `DESIGN.md` mandiri (_Swiss Editorial Ledger + Trust Ledger 60/30/10_), menaikkan `docs/PRD.md` ke **v2.2** (Tata Kelola Seluruh Skill AI, Standar Upload Media Aman, Lazy Loading 4-Lapis & Quality Gate 95–99+), serta menyinkronkan `AGENTS.md` dan seluruh rules IDE.
- Membangun pondasi backend optimasi gambar zero-dependency **PHP 8.4 GD Native**: `App\Enums\MediaPreset`, `App\Support\Media\ProcessedMedia`, `App\Support\Media\ImageOptimizationService`, `App\Http\Requests\UploadOrgLogoRequest`, `App\Http\Controllers\MediaController`, dan endpoint `POST/DELETE /org-settings/logo` di `OrgSettingsController` + `routes/web.php`.
- Membangun pondasi frontend performa & media: `resources/js/lib/image-compressor.ts`, `resources/js/components/pengadaan/optimized-image.tsx`, refactor lazy layouts di `resources/js/app.tsx` (entry `app.js` turun 41.4% dari `190.63 kB` menjadi `111.74 kB`), guardrail `no-restricted-imports` di `vite.config.ts`, panel upload logo di `resources/js/pages/org-settings/edit.tsx`, serta Pest tests (`ImageOptimizationServiceTest`, `OrgLogoUploadTest`).

## [2026-12-13] Chore (Rules): Aturan Format Commit Otomatis untuk Cursor & Grok Build

- Menambahkan `.cursorrules` (root repo) agar tombol _Generate Commit Message_ mematuhi regex `CommitMessageValidator`.
- Menambahkan `.cursor/rules/commit-convention.mdc`, `.cursor/commands/commit.md` (`/commit`), dan `.grok/rules/commit-convention.md`.

## [Baseline Tahap 1] Feat/DB (Core): Fondasi Multi-Tenant, Skema ≤ 12 Karakter & Master Data

- Menstandarisasi 23 tabel & kolom buatan proyek ≤ 12 karakter (dijaga `SchemaNamingConventionTest`) tanpa mengubah 5 tabel bawaan Laravel 13/Fortify.
- Mengaktifkan `Model::shouldBeStrict()` anti-N+1, tema warna Trust Ledger (60/30/10), komponen reusable di `resources/js/components/pengadaan/`, Master Data (`Department`, `Budget` + `BudgetGuardService`, `Vendor`, `CatalogItem`, `ApprovalRule`), `TeamController` + `OrgInvite`, `OrgSettingsController`, `AuditLogger`, dan Git hook `.githooks/commit-msg`.
