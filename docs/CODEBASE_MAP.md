# Peta Inventaris Codebase Aktif (`CODEBASE_MAP.md`)

> **Aturan Map-First (Wajib):** Baca file ini **sebelum** membuat model, controller, service, utility, atau komponen UI baru untuk mencegah duplikasi. File ini selalu diperbarui _in-place_ (ringkas `< 200` baris, bukan log kronologis).

## 1. Backend — Domain, Support & Enums (`app/`)

| Layer                | Nama                                                                                                                                                               | Lokasi                                              | Tanggung Jawab Utama                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Domain Service       | `BudgetGuardService`                                                                                                                                               | `app/Domain/Budget/Services/BudgetGuardService.php` | Hitung Allocated/Committed/Spent/Available & row-locking guardrail                                  |
| Domain DTO / Exc     | `BudgetCheckResult`, `OverBudgetException`                                                                                                                         | `app/Domain/Budget/`                                | Hasil pengecekan batas anggaran & exception mode blokir                                             |
| Domain PR & Approval | `PurchaseRequestService`, `ApprovalEngineService`, `MagicLinkService`, `ApprovalNotificationService`                                                               | `app/Domain/Procurement/Services/`                  | Siklus PR, resolusi tahap anti self-approval, token 1-klik SHA-256, notifikasi Email/WA/Slack       |
| Domain PO & Vendor   | `PurchaseOrderService`, `PurchaseOrderPdfService`, `VendorNotificationService`                                                                                     | `app/Domain/Procurement/Services/`                  | Konversi PR ke PO, PDF bilingual berlogo PNG + QR, kirim Email+PDF & WA, portal vendor              |
| Domain GRN & Match   | `GoodsReceiptService`, `InvoiceMatchService`, `InvoiceManagementService`                                                                                           | `app/Domain/Procurement/Services/`                  | GRN parsial/penuh, konfirmasi jasa, 3-Way/2-Way Match, override Finance, pembayaran & auto-close PO |
| Domain Analitik/Expt | `DashboardAnalyticsService`, `AccountingExportService`                                                                                                             | `app/Domain/Analytics/`, `app/Domain/Reporting/`    | Analitik dasbor per role (`Inertia::defer`), export akuntansi CSV BOM / Excel `.xls` anti-injection |
| Support Sequence     | `SequenceService`                                                                                                                                                  | `app/Support/SequenceService.php`                   | Penomoran dokumen atomic `lockForUpdate` (`PR-`, `PO-`, `GRN-`)                                     |
| Support Media        | `ImageOptimizationService`, `ProcessedMedia`                                                                                                                       | `app/Support/Media/`                                | Optimasi gambar PHP 8.4 GD Native (anti Pixel Flood, strip EXIF, WebP+PNG/Thumb, private disk)      |
| Support Tenant       | `TenantContext`                                                                                                                                                    | `app/Support/TenantContext.php`                     | Resolusi organisasi aktif & peran user untuk isolasi multi-tenant                                   |
| Support Audit        | `AuditLogger`                                                                                                                                                      | `app/Support/AuditLogger.php`                       | Pencatatan audit trail permanen (`audit_logs`)                                                      |
| Support Git/Docs     | `CommitMessageValidator`, `DocsSyncAdvisor`                                                                                                                        | `app/Support/`                                      | Validasi format commit & pengingat sinkronisasi `docs/` saat pre-commit                             |
| Enums                | `MediaPreset`, `OrganizationRole`, `PurchaseType`, `PurchaseRequestStatus`, `PurchaseOrderStatus`, `InvoiceMatchStatus`, `PaymentStatus`, `AccountingExportFormat` | `app/Enums/`                                        | Nilai baku domain, preset optimasi media, dan preset kolom akuntansi                                |

## 2. Backend — Models (`app/Models/`, Skema ≤ 12 Karakter)

- **Tenant Concern:** `Concerns\BelongsToOrganization` (global scope otomatis per `org_id`).
- **Auth & Org:** `User`, `Organization` (`orgs`), `OrganizationMember` (`org_users`), `OrgInvite` (`org_invites`).
- **Master Data:** `Department` (`depts`), `Budget` (`budgets`), `Vendor` (`vendors`), `CatalogItem` (`items`), `ApprovalRule` (`aprv_rules`), `ApprovalRuleStep` (`aprv_steps`).
- **Transaksi Inti:** `PurchaseRequest` (`prs`), `PurchaseRequestItem` (`pr_items`), `ApprovalStep` (`pr_aprvs`), `MagicActionToken` (`magic_links`), `PurchaseOrder` (`pos`), `PurchaseOrderItem` (`po_items`), `GoodsReceipt` (`grns`), `GoodsReceiptItem` (`grn_items`), `VendorInvoice` (`invoices`), `VendorInvoiceItem` (`inv_items`).
- **Audit & SaaS:** `AuditLog` (`audit_logs`), `Plan` (`plans`), `Subscription` (`subs`).

## 3. Backend — Controllers, Requests & Routes (`routes/web.php`)

| Modul                | Controller                                                                                                      | Route Utama                                                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Onboarding & Tenant  | `OrganizationOnboardingController`, `OrganizationSwitchController`                                              | `/onboarding/organization`, `/organizations/switch`                                                                                                 |
| Dasbor               | `DashboardController`                                                                                           | `GET /dashboard`                                                                                                                                    |
| Permintaan Beli (PR) | `PurchaseRequestController`, `StorePurchaseRequestRequest`                                                      | `/purchase-requests/*` (CRUD draf, submit, duplikat ditolak, batal)                                                                                 |
| Persetujuan & Link   | `ApprovalInboxController`, `MagicApprovalController`, `DecideApprovalRequest`                                   | `GET /approvals`, `POST /approvals/{step}/decide`, `GET/POST /approve/{token}`                                                                      |
| Pesanan Beli (PO)    | `PurchaseOrderController`, `IssuePurchaseOrderRequest`, `SendPurchaseOrderRequest`                              | `/purchase-orders/*`, `POST /purchase-requests/{pr}/issue-po`                                                                                       |
| Portal Vendor Publik | `VendorPortalController`, `VendorConfirmPoRequest`, `VendorUploadInvoiceRequest`                                | `GET/POST /v/po/{token}/*` (unduh PDF, konfirmasi ETA, upload invoice PDF/Foto)                                                                     |
| Penerimaan & Jasa    | `GoodsReceiptController`, `StoreGoodsReceiptRequest`, `ConfirmServiceCompletionRequest`                         | `GET /goods-receipts`, `POST /purchase-orders/{po}/grns`, `POST /purchase-orders/{po}/confirm-service`                                              |
| Invoice & Match      | `VendorInvoiceController`, `StoreManualInvoiceRequest`, `OverrideInvoiceRequest`, `UpdateInvoicePaymentRequest` | `GET /invoices`, `GET /invoices/{inv}`, `POST /purchase-orders/{po}/invoices/manual`, `POST /invoices/{inv}/rematch` / `override` / `payment`       |
| Log Audit Permanen   | `AuditLogController`                                                                                            | `GET /audit-logs` (Owner/Admin only, immutable, filter & diff JSON)                                                                                 |
| Export Akuntansi     | `AccountingExportController`, `AccountingExportRequest`                                                         | `GET /reports/export`, `GET /reports/export/download` (Owner/Admin/Finance, Accurate/Jurnal/Xero/QuickBooks)                                        |
| Departemen & Cabang  | `DepartmentController`                                                                                          | `GET/POST /departments`, `PATCH /departments/{department}`                                                                                          |
| Anggaran             | `BudgetController`                                                                                              | `GET/POST /budgets`                                                                                                                                 |
| Vendor               | `VendorController`                                                                                              | `GET/POST /vendors`                                                                                                                                 |
| Katalog Item         | `CatalogItemController`                                                                                         | `GET/POST /catalog-items`                                                                                                                           |
| Aturan Persetujuan   | `ApprovalRuleController`                                                                                        | `GET/POST /approval-rules`, `DELETE /approval-rules/{approvalRule}`                                                                                 |
| Tim & Undangan       | `TeamController`                                                                                                | `GET /team`, `POST /team/invites`, `POST /invites/{token}/accept`, `PATCH /team/members/{member}`                                                   |
| Pengaturan & Logo    | `OrgSettingsController`, `UploadOrgLogoRequest`                                                                 | `GET/PATCH /org-settings`, `POST/DELETE /org-settings/logo`                                                                                         |
| Media Private        | `MediaController`                                                                                               | `GET /media/org-logo/{orgUlid}`, `GET /media/invoice-file/{invoiceUlid}`, `GET /media/grn-file/{grnUlid}`, `GET /media/payment-proof/{invoiceUlid}` |
| Bahasa & Profil      | `LocaleController`, `Settings/ProfileController`, `Settings/SecurityController`                                 | `POST /locale`, `/settings/*`                                                                                                                       |

## 4. Frontend — Komponen Reusable Pengadaan (`resources/js/components/pengadaan/`)

| Komponen                   | Fungsi                                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `PageHeader`               | Judul halaman (`<h1>`), deskripsi, dan slot aksi kanan                                                            |
| `FormField`                | Label, input aksesibel (`aria-invalid`, `aria-describedby`), dan pesan error                                      |
| `FormDialog`               | Modal dialog form standar dengan aksi Batal/Simpan & loading state                                                |
| `RadioCardGroup`           | Pilihan radio kartu aksesibel (`<fieldset>` + `<legend>`) untuk 2–5 opsi                                          |
| `BudgetProgressBar`        | Bilah progres utilisasi anggaran dengan warna semantik                                                            |
| `StatusBadge`              | Badge warna & label status PR/PO/Invoice terpusat                                                                 |
| `LocaleToggle`             | Pengalih bahasa ID/EN terpusat                                                                                    |
| `EmptyState`               | Tampilan data kosong seragam                                                                                      |
| `OptimizedImage`           | Pembungkus `<img>` wajib `width`/`height`/`alt` (anti-CLS, `loading="lazy"` default, `priority` khusus LCP)       |
| `DashboardAnalyticsCharts` | Grafik interaktif Recharts (Tren Belanja 6 Bulan & Top 5 Vendor) dimuat secara `React.lazy()` khusus `/dashboard` |
| `AppErrorBoundary`         | React Error Boundary akar aplikasi dengan layar pemulihan ramah pengguna & tombol muat ulang                      |

## 5. Frontend — Utilities, Hooks & Entry (`resources/js/`)

- **Entry & SSR-Safe Layouts:** `resources/js/app.tsx` (Async Layout Preloading di `resolve()`, HMR Root Registry `WeakMap`, `AppErrorBoundary`).
- **Utilities:** `resources/js/lib/image-compressor.ts` (pre-kompresi WebP browser + validasi batch 25 MB / 5 file), `resources/js/lib/utils.ts` (`cn`).
- **Hooks:** `use-translation.ts`, `use-appearance.tsx`, `use-flash-toast.ts`, `use-mobile.tsx`, `use-current-url.ts`, `use-clipboard.ts`, `use-initials.tsx`, `use-two-factor-auth.ts`.
- **Halaman (`resources/js/pages/`):** `welcome`, `dashboard`, `onboarding/organization`, `purchase-requests/index|form|show`, `purchase-orders/index|show`, `goods-receipts/index`, `invoices/index|show`, `audit-logs/index`, `reports/export`, `approvals/index`, `public/magic-approval`, `public/vendor-po`, `departments/index`, `budgets/index`, `vendors/index`, `catalog-items/index`, `approval-rules/index`, `team/index`, `org-settings/edit`, `auth/*`, `settings/*`.

## 6. Guardrails, Git Hooks, Seeders & Test Suites

- **Seeders (`database/seeders/`):** `PlanSeeder`, `DemoOrganizationSeeder`, `SuperAdminSeeder`.
- **Git Hooks (`.githooks/`):** `commit-msg` (`scripts/validate-commit-msg.php` — hard block format commit), `pre-commit` (`scripts/check-docs-sync.php` — non-blocking warning sinkronisasi `docs/`).
- **Test Penjaga Utama (`tests/`):** `SchemaNamingConventionTest` (batas 12 karakter), `TenantIsolationTest`, `BudgetGuardTest`, `ImageOptimizationServiceTest`, `OrgLogoUploadTest`, `PurchaseRequestFlowTest`, `ApprovalAndMagicLinkTest`, `PurchaseOrderFlowTest`, `VendorPortalTest`, `GoodsReceiptAndMatchingTest`, `InvoiceOverrideAndPaymentTest`, `DashboardAnalyticsTest`, `AuditLogIndexTest`, `AccountingExportTest`, `SuperAdminSeederTest`, `CommitMessageValidatorTest`, `DocsSyncAdvisorTest`.
