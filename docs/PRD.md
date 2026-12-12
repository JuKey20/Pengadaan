# Product Requirements Document (PRD) — Pengadaan

| Metadata               | Detail                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Product Name**       | **Pengadaan** _(Working Folder: `D:\Yah gtu deh\web\Bussines\pengadaan`)_                                                 |
| **Document Version**   | v1.0 (Draft for Approval)                                                                                                 |
| **Product Category**   | B2B SaaS — Smart Procurement & Spend Approval                                                                             |
| **Target Market**      | Bilingual (**Bahasa Indonesia `id` + English `en`**); Launch Indonesia, Ready for Global (USD)                            |
| **Target Segment**     | Growing SMB & Multi-Branch Operations (15–150 staff: F&B multi-outlet, clinics, startups, trading/distributors, agencies) |
| **Distribution Model** | 100% Online / Self-Serve PLG (1-Click Demo Sandbox + 14-Day Free Trial)                                                   |
| **Target Tech Stack**  | **Laravel 13 (PHP 8.4+)**, Inertia.js v2, React 19 (TypeScript), Tailwind CSS v4, shadcn/ui, MySQL 8 / MariaDB, Redis     |
| **Delivery Target**    | Solo Full-Time MVP in 6–8 Weeks                                                                                           |

---

## 1. Executive Summary & Problem Statement

### 1.1 The Problem

Growing businesses with 15–150 employees and multiple departments or branches still manage purchasing through scattered **WhatsApp chats, verbal approvals, and spreadsheets**. This creates four painful, recurring leaks:

1. **Zero Pre-Spend Control:** Accounting apps (Accurate, Mekari Jurnal, Xero, QuickBooks) record money _after_ it leaves the bank. Managers only realize a department is over budget at month-end.
2. **Approval Bottlenecks:** Requesters wait days because directors/managers forget to reply to chat messages or refuse to log into clunky ERP software.
3. **Invoice & Delivery Mismatches:** Finance accidentally pays vendor invoices with inflated unit prices or quantities that were never fully delivered.
4. **No Audit Trail:** When cash leaks or vendors dispute orders, no one can trace who requested, who approved, what was actually received, or why a price changed.

### 1.2 The Solution

**Pengadaan** is a lightweight, self-serve **Pre-Spend Control & Procurement SaaS** that turns messy WhatsApp purchase requests into a clean, auditable workflow:

- **Budget Guardrails** reserve department funds the moment a Purchase Request (PR) is submitted.
- **1-Click Magic-Link Approvals** let busy managers approve/reject directly from WhatsApp, Email, or Slack without logging in.
- **Zero-Login Vendor Magic Links** let suppliers confirm POs and upload invoices directly — zero vendor account creation friction.
- **Automated 3-Way Match (Goods) & 2-Way Match (Services)** catches quantity and price discrepancies automatically before Finance pays.

### 1.3 Success Metrics (MVP Launch Criteria)

- **Time-to-Aha:** A landing-page visitor experiences the full PR → Approval → 3-Way Match flow via **1-Click Instant Demo** in **< 60 seconds**.
- **Onboarding Speed:** A new user creates a workspace, adds 1 department budget, and submits their first PR in **< 5 minutes**.
- **Approval Velocity:** Approvers complete a magic-link approval from mobile in **< 15 seconds**.
- **Commercial Validation:** First **10 paying SMB subscribers** acquired purely online (self-serve trial → paid via Midtrans IDR or Lemon Squeezy USD).

---

## 2. Target Personas & Scoped RBAC Matrix

### 2.1 User Personas

1. **Owner / Director (`owner`)** — Approves high-value purchases on mobile (WhatsApp/Email), monitors company-wide spend vs. budget, owns billing & organization settings.
2. **Operations / Branch Manager (`approver`)** — Oversees one or more branches/departments; reviews team PRs against branch budgets and approves quickly.
3. **Finance / Purchasing Officer (`finance`)** — Assigns vendors to approved PRs (if unspecified), issues POs, reviews 3-Way/2-Way Match variances, marks invoices paid, exports data to accounting software.
4. **Outlet / Department Staff (`requester`)** — Submits PRs for daily goods or services, records physical Goods Receipts (GRN + Surat Jalan photo) or Service Acceptance.
5. **Workspace Admin (`admin`)** — Configures departments, budgets, vendors, item catalog, approval rules, and team members.
6. **External Vendor _(No Account Required)_** — Interacts exclusively via expiring signed Magic Link (`/v/po/{token}`) to download PO PDF, confirm ETA, and upload invoice.

### 2.2 Scoped Visibility & Permission Matrix

| Capability                                     |     `requester`     |                         `approver`                          |  `finance`   |      `admin`      |       `owner`        |
| ---------------------------------------------- | :-----------------: | :---------------------------------------------------------: | :----------: | :---------------: | :------------------: |
| **Transaction Visibility Scope**               | Own department only | All managed departments (>1 supported) + assigned approvals | Company-wide |   Company-wide    |     Company-wide     |
| Create / Edit Own Draft PR                     |         Yes         |                             Yes                             |     Yes      |        Yes        |         Yes          |
| Approve / Reject Assigned PR Steps             |         No          |                             Yes                             |     Yes      |        Yes        |         Yes          |
| Assign Vendor & Issue PO                       |         No          |                             No                              |     Yes      |        Yes        |         Yes          |
| Record GRN / Service Acceptance                |    Own dept POs     |                      Managed dept POs                       |     Yes      |        Yes        |         Yes          |
| Review 3-Way / 2-Way Match & Override Variance |         No          |                             No                              |     Yes      |        Yes        |         Yes          |
| Mark Invoice Scheduled / Paid                  |         No          |                             No                              |     Yes      |        Yes        |         Yes          |
| Manage Departments, Budgets, Vendors, Catalog  |      View own       |                        View managed                         |  Full CRUD   |     Full CRUD     |      Full CRUD       |
| Manage Approval Rules & Team Members           |         No          |                             No                              |      No      |     Full CRUD     |      Full CRUD       |
| View Immutable Audit Logs                      |      Own dept       |                        Managed depts                        | Company-wide |   Company-wide    |     Company-wide     |
| Manage Organization Settings & Billing         |         No          |                             No                              |      No      | Org settings only | Full (incl. Billing) |

---

## 3. Scope Boundaries (MVP v1.0 vs. Phase 2)

> [!IMPORTANT]
> **Explicit Out of Scope (Not Building in MVP v1.0):**
>
> - **Full Vendor Portal with Vendor Login Accounts** — replaced by Zero-Login Vendor Magic Links.
> - **Multi-Vendor RFQ / Bidding & Quote Comparison** — deferred to Phase 2.
> - **1-PR Split into Multiple Vendor POs** — MVP enforces 1 PR = 1 Vendor/PO (keep workflow clean & fast).
> - **Live 2-Way ERP/Accounting API Sync** — MVP delivers structured CSV/Excel export presets for Accurate, Mekari Jurnal, Xero, and QuickBooks.
> - **Full Warehouse/Inventory Bin Ledger or Manufacturing BOM** — GRN tracks PO receiving quantities only.
> - **Direct Bank Disbursement Execution** — MVP tracks payment status (`unpaid` → `scheduled` → `paid`) and payment proof attachments.

---

## 4. Functional Requirements & Acceptance Criteria

### FR-01: Self-Serve Acquisition, 1-Click Instant Demo & Onboarding

- **Landing Page (`/`):** Bilingual (`id`/`en`) marketing page explaining the pain point, visual workflow preview, IDR/USD pricing toggle, **"Mulai Uji Coba 14 Hari / Start 14-Day Free Trial"** CTA, and **"Coba Demo Instan / Try Instant Demo"** button.
- **1-Click Instant Demo (`/demo/start`):** Logs visitor into a pre-seeded, sandboxed demo account (`PT Kopi Nusantara Ops` in ID / `Northstar Operations` in EN) with role-switcher banner (Owner / Finance / Approver / Requester) and automatic daily reset; mutating destructive settings (password/delete account) is disabled in demo mode.
- **Workspace Onboarding (`/onboarding/organization`):** Newly registered users configure Company Name, Default Currency (`IDR`, `USD`, `SGD`, `EUR`), Default Language (`id`/`en`), Tax Label (`PPN`/`VAT`), Default Tax Rate, and Budget Enforcement Mode (`warn` vs `block`).
- **Acceptance Criteria:**
    - Submitting onboarding atomically creates: `Organization`, `Owner` membership, 2 starter departments, 14-day `trialing` Starter subscription, and an `organization.created` audit log.

### FR-02: Strict Multi-Tenancy & Workspace Switcher

- Single-database multi-tenancy using `organization_id` on all tenant tables, enforced by `TenantContext` + `BelongsToOrganization` Global Scope + Laravel Policies.
- Users belonging to multiple organizations can switch via sidebar switcher (`POST /organizations/switch`); attempting to switch to an unauthorized organization returns `403 Forbidden`.
- All public routes and URLs use `ULID` identifiers — never sequential numeric IDs.

### FR-03: Master Data (Departments, Multi-Branch Managers, Vendors, Optional Item Catalog)

- **Departments / Branches:** Code, Name, active flag, primary manager, plus `department_managers` pivot so **1 Approver can oversee multiple branches/departments**.
- **Vendors:** Code, Name, Contact, Email, WhatsApp number, Address, Tax ID (NPWP/TIN), Bank details, Default Payment Terms (days), active status, and vendor spend history view.
- **Optional Item Catalog (`catalog_items`):** SKU/code (optional), Item Name, Default Unit (`pcs`, `kg`, `dus`, `bulan`, `paket`), Purchase Type (`goods` / `service`), Default Vendor (optional), Last Reference Unit Price, active flag.
    - _Auto-learning UX:_ When a PO is issued for a catalog item, optionally update `last_unit_price` so future PR estimates stay accurate.

### FR-04: Department Budgets & Real-Time Budget Guardrail Engine

- Budgets allocated per Department for a period (`monthly`, `quarterly`, `annual`) with currency and `allocated_amount` (`DECIMAL(18,2)`).
- **Exact Budget Math (Real-Time):**
    - **Allocated:** Budget limit for the active period matching the PR's date.
    - **Committed:** Sum of PRs in `pending_approval` or `approved` (not yet converted) + open POs (not yet matched/invoiced).
    - **Spent:** Sum of Vendor Invoices in `matched` or `override_approved` status (regardless of whether cash payment is completed, as the liability is finalized).
    - **Available:** `Allocated - Committed - Spent`.
- **Commitment Lifecycle & Concurrency Safety:**
    - Budget is **reserved (`Committed`) immediately upon PR Submission** inside a MySQL transaction with pessimistic row lock (`SELECT ... FOR UPDATE` on the `budgets` row) to prevent concurrent over-spend.
    - If PR is **Rejected** or **Cancelled** (or PO is **Cancelled**), committed amount is **automatically released**.
    - When `Available < PR Total`:
        - In **`warn`** mode: Shows clear warning banner, allows submission, and tags PR with `over_budget_flagged = true` (highlighted prominently to Approvers!).
        - In **`block`** mode: Prevents submission with clear remaining-budget breakdown until PR amount is lowered or Finance increases budget.

### FR-05: Configurable Multi-Level Approval Rules Engine

- Rules scoped by `department_id` (specific department overrides global org default), `min_amount`, `max_amount` (nullable = infinity), `priority`, and active flag.
- Each rule defines ordered steps (`step_order`: 1, 2, 3...) resolving to: `department_manager`, `specific_user`, `role_finance`, or `role_owner`.
- **Smart Routing Edge Cases:**
    - If the Requester is also the resolved Approver on a step, auto-skip self-approval (unless they are the sole owner/approver in a small org, in which case allow explicit self-confirm).
    - Duplicate consecutive approvers across steps are automatically deduplicated.

### FR-06: Purchase Request (PR) — Goods vs. Service & Hybrid Line Items

- Requester creates a PR with: Title, Department (scoped to accessible departments), **Purchase Type** (`goods` = physical delivery / 3-Way Match, or `service` = jasa/langganan / 2-Way Match), Needed-by Date, Justification, optional Suggested Vendor, Currency, Tax Rate, and line items.
- **Hybrid Line Items:** User can search & pick from **Item Catalog** (auto-filling unit, price, vendor) **OR** type free-text ad-hoc item name, unit, quantity, and estimated unit price.
- Live **Budget Impact Bar** updates client-side as line items change, showing remaining department budget before & after this PR.
- Draft PRs can be edited/deleted by requester; once submitted (`pending_approval`), line items are locked.

### FR-07: 1-Click Signed Magic-Link Approval (In-App, Email, WhatsApp, Slack)

- On PR submission, notify only the **currently active step's approver** via configured channels:
    - In-App Approval Inbox (`/approvals`)
    - Email with itemized summary + signed review/approval link
    - WhatsApp Adapter (`WhatsAppDriverInterface`: `LogDriver`, `FonnteDriver`, `MetaCloudDriver`)
    - Optional Slack Incoming Webhook (Block Kit summary card)
- **Public Magic-Link Security (`/approve/{token}`):**
    - Cryptographically random 64-char token stored as `SHA-256` hash (`magic_action_tokens`), single-use, 72-hour expiry.
    - `GET /approve/{token}` renders a mobile-first read-only review screen (PR summary, items, budget impact bar, over-budget badge) with explicit **Approve** and **Reject (requires reason)** `POST` buttons — immune to email link scanners/pre-fetchers!
    - Records `decided_via`, `decided_ip`, `decided_at`, and appends to `audit_logs`.

### FR-08: Purchase Order (PO) Conversion & Branded Bilingual PDF

- **1 PR = 1 PO Conversion:**
    - If PR has `suggested_vendor_id` set → upon final approval, automatically generate a PO (`status = issued`) with atomic sequential number (`PO-2026-0001` via row lock on `organizations.po_next_number`).
    - If PR has **no vendor** → PR stays in `approved` ("Ready for PO Assignment" queue); Finance/Admin selects Vendor, confirms final unit prices/payment terms, and clicks **Issue PO** (transitioning PR → `converted_to_po`).
- **Branded Bilingual PO PDF:** Generated asynchronously via Redis queue (`dompdf`), containing org logo, company/vendor details, NPWP/TIN, itemized breakdown, tax (`PPN`/`VAT`), payment terms, shipping address (for `goods`), and a QR code linking to PO verification.

### FR-09: Zero-Login Vendor Magic Link (`/v/po/{token}`)

- Sending a PO emails/WhatsApps the vendor the PO PDF + an expiring signed link (valid 30 days or until PO closed).
- Without creating an account, the vendor can:
    1. View PO details & download official PO PDF.
    2. Click **Confirm Order** (sets `status = vendor_confirmed`, records `vendor_confirmed_at`, optional ETA date & vendor note).
    3. **Upload Vendor Invoice** (Invoice #, Invoice Date, Due Date, billed quantities/unit prices, tax, PDF/JPG attachment max 10MB stored on private disk).
- Duplicate `(organization_id, vendor_id, invoice_number)` submissions are blocked with a clear bilingual error.

### FR-10: Goods Receipt (GRN), Service Acceptance & Automated 3-Way / 2-Way Match

- **For `purchase_type = goods` (3-Way Match):**
    - Staff records one or more **Goods Receipts (GRN)** against a PO (partial & multi-shipment supported), capturing `delivery_note_number` (No. Surat Jalan), photo/PDF proof, per-line `quantity_received`, and condition notes.
    - PO transitions automatically: `vendor_confirmed` / `sent` → `partially_received` → `received`.
    - **3-Way Match Engine** compares **PO** vs. **Cumulative GRN Received Qty** vs. **Vendor Invoice**:
        - `matched` if for every line: `qty_billed <= qty_received` AND `|unit_price_billed - po_unit_price| / po_unit_price <= tolerance%` AND invoice total matches within tolerance.
        - Otherwise `variance_detected` with structured flags: `not_yet_received`, `qty_overbilled`, `price_mismatch`, `tax_mismatch`.
- **For `purchase_type = service` (2-Way Match):**
    - No GRN/Surat Jalan required; Requester or Approver clicks **Confirm Service Completed** (optional completion note/deliverable attachment).
    - **2-Way Match Engine** compares **PO** vs. **Vendor Invoice** within `invoice_tolerance_percent` (flags `service_not_confirmed`, `price_mismatch`, `total_mismatch`).
- **Finance Exception Handling & Payment Tracking:**
    - Finance can **Override & Approve Variance** with a mandatory justification (logged permanently in `audit_logs`), or reject/request revision.
    - Finance updates `payment_status`: `unpaid` → `scheduled` → `paid` (with paid timestamp + payment proof attachment).

### FR-11: Executive Dashboard, Audit Trail, Accounting Exports & i18n

- **Dashboard:** Role-scoped KPIs (Active Budget & utilization bar, Pending Approvals count + quick inbox, Open POs value, Flagged Match Variances, Upcoming Due Invoices), recent PRs, and audit timeline.
- **Immutable Audit Trail (`/audit-logs`):** Append-only log searchable by event, actor, and document number (no update/delete endpoints exist).
- **Accounting-Ready Exports:** Filtered CSV/Excel exports of POs and Matched/Paid Invoices with column presets tailored for **Accurate**, **Mekari Jurnal**, **Xero**, and **QuickBooks**.
- **Bilingual UI (`id` / `en`):** Instant toggle persisted to `users.locale` (and session for guests), affecting UI copy, email/WA notifications, and PO PDF language.

---

## 5. Monetization, Trial & Quota Rules

### 5.1 Pricing Tiers (IDR & USD)

| Tier        | Indonesia (IDR / bln) | Global (USD / mo) | Max Active Users | Max Departments | Max POs / Month | Key Unlocked Features                                                            |
| ----------- | --------------------: | ----------------: | ---------------: | --------------: | --------------: | -------------------------------------------------------------------------------- |
| **Starter** |            Rp 399.000 |              \$29 |               10 |               5 |             100 | Core PR → Approval → PO → 3-Way/2-Way Match, Email Magic Link, Vendor Magic Link |
| **Growth**  |            Rp 999.000 |              \$79 |               35 |              15 |             500 | + WhatsApp & Slack Approval, Accounting Export Presets, Item Catalog             |
| **Scale**   |          Rp 2.490.000 |             \$199 |              150 |       Unlimited |           5.000 | + Custom PO Branding/Terms, Multi-Branch Analytics, Priority Support             |

### 5.2 Trial, Read-Only Expiry & Dual-Gateway Billing

- **14-Day Free Trial:** Full **Growth** feature set, no credit card required at signup.
- **Expired Trial / Past-Due Behavior (Read-Only Grace Mode):**
    - Users can still log in, view all historical PRs/POs/Invoices/Audit Logs, and export CSVs/PDFs (zero hostage data!).
    - Creating/submitting new PRs, issuing POs, or inviting new members returns a friendly upgrade banner (`402/403` guarded by `PlanQuotaService`).
- **Dual-Gateway Billing Adapter (`BillingGatewayInterface`):**
    - **Indonesia (`IDR`):** Midtrans (Snap — QRIS, Virtual Account BCA/Mandiri/BNI/BRI, GoPay) or Xendit.
    - **Global (`USD`):** Lemon Squeezy or Paddle (Merchant of Record handling global VAT/Sales Tax automatically).
    - **Dev/Testing:** `SandboxBillingGateway` for automated verification without live keys.
    - Webhooks verify HMAC signatures and enforce idempotency on `gateway_event_id`.

---

## 6. Domain Workflows & Data Model Diagrams

### 6.1 End-to-End Business Flow (Goods 3-Way vs. Service 2-Way)

```mermaid
flowchart TD
    PR["Requester creates PR (Hybrid Catalog or Free-Text)"] --> TYPE{"Purchase Type?"}
    TYPE -- "Goods (Barang)" --> BG["Budget Guard Check + Row Lock (Committed)"]
    TYPE -- "Service (Jasa)" --> BG
    BG -- "Over Budget (Block Mode)" --> BLK["Submission Blocked"]
    BG -- "OK / Soft Warning" --> APP["Multi-Level Approval Engine (In-App / Email / WA / Slack)"]
    APP -- "Rejected" --> REL["PR Rejected -> Budget Committed Released"]
    APP -- "All Steps Approved" --> VCHK{"Vendor Selected?"}
    VCHK -- "No" --> FINQ["Finance Vendor Assignment Queue"]
    FINQ --> PO["Issue PO + Branded PDF + Vendor Magic Link"]
    VCHK -- "Yes" --> PO
    PO --> VPORT["Vendor Magic Link: Confirm PO + Upload Invoice"]
    PO --> REC{"Goods or Service?"}
    REC -- "Goods" --> GRN["Record GRN (Partial/Full + Surat Jalan)"]
    REC -- "Service" --> SVC["Confirm Service Completed"]
    GRN --> MATCH3["3-Way Match Engine (PO vs GRN vs Invoice)"]
    SVC --> MATCH2["2-Way Match Engine (PO vs Invoice)"]
    VPORT --> MATCH3
    VPORT --> MATCH2
    MATCH3 --> FIN["Matched / Variance Override -> Budget Committed to Spent -> Paid"]
    MATCH2 --> FIN
```

### 6.2 Core State Machines

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> pending_approval : Submit (Reserve Budget)
    draft --> cancelled : Cancel
    pending_approval --> approved : Final Step Approved
    pending_approval --> rejected : Any Step Rejected (Release Budget)
    pending_approval --> cancelled : Requester Cancels (Release Budget)
    approved --> converted_to_po : PO Issued
    converted_to_po --> [*]
```

### 6.3 Core Entity Relationship Diagram (Updated for PRD v1.0)

```mermaid
erDiagram
    organizations ||--o{ organization_members : has
    users ||--o{ organization_members : joins
    organizations ||--o{ departments : has
    departments ||--o{ department_managers : overseen_by
    users ||--o{ department_managers : manages
    departments ||--o{ budgets : allocates
    organizations ||--o{ vendors : manages
    organizations ||--o{ catalog_items : stores
    vendors ||--o{ catalog_items : default_for
    organizations ||--o{ approval_rules : defines
    approval_rules ||--o{ approval_rule_steps : steps
    organizations ||--o{ purchase_requests : tracks
    purchase_requests ||--o{ purchase_request_items : items
    purchase_requests ||--o{ approval_steps : approvals
    purchase_requests ||--o| purchase_orders : converts_to
    purchase_orders ||--o{ purchase_order_items : items
    purchase_orders ||--o{ goods_receipts : receives
    purchase_orders ||--o{ vendor_invoices : billed_by
    organizations ||--o{ magic_action_tokens : issues
    organizations ||--o{ audit_logs : logs
    organizations ||--o{ subscriptions : subscribes
    plans ||--o{ subscriptions : defines
```

---

## 7. Non-Functional Requirements, Tech Stack & Engineering Boundaries

### 7.1 Target Tech Stack & Laravel 13 Transition

> [!NOTE]
> **Framework Version Alignment:**
>
> - Currently scaffolded in `D:\Yah gtu deh\web\Bussines\pengadaan`: **Laravel `v12.77.0`** (from `laravel/react-starter-kit v1.0.1`).
> - **PRD Target:** **Laravel 13** (PHP 8.4.12 local Laragon fully supported; security fixes until March 2028).
> - **Next Step Option:** Once you approve this PRD, you may either install a fresh **Laravel 13 + React Starter Kit** manually in `D:\Yah gtu deh\web\Bussines\pengadaan` (and we will port/build all PRD modules cleanly onto it using Laravel 13 conventions) OR ask me to upgrade the existing scaffold directly to Laravel 13.

### 7.2 Performance, Security & Accessibility Targets

- **Performance:** Dashboard initial load **< 300ms** server time (indexed queries, zero N+1 via eager loading); LCP **< 2.5s**; CLS **< 0.1**; PDF generation & notifications always dispatched asynchronously via Redis Queue.
- **Security:**
    - Zero cross-tenant leakage (enforced by Global Scope + Laravel Policies + automated `TenantIsolationTest`).
    - Monetary math strictly `DECIMAL(18,2)` (and `DECIMAL(14,4)` quantities) — never floats for financial sums.
    - Magic-link tokens hashed (`SHA-256`), time-bounded, rate-limited, and state changes strictly `POST`-only with CSRF protection.
    - Private file storage for vendor invoices, Surat Jalan, and payment proofs served via authorized temporary signed URLs.
- **Mobile & Accessibility:** Magic-link approval and GRN capture pages must work smoothly at **375px mobile width**, with `>= 48px` tap targets, `16px+` inputs (no iOS zoom), accessible error announcements, and WCAG AA contrast.

### 7.3 Engineering Boundaries

- **Always Do:** Write Pest/PHPUnit feature tests for every domain service (especially tenant isolation, RBAC visibility, budget locking, and 3-way/2-way match math); run `php artisan test` and `npm.cmd run build` before finishing any milestone; keep `lang/id/app.php` and `lang/en/app.php` in sync.
- **Ask First:** Adding paid third-party SaaS SDKs, changing core pricing limits, or modifying destructive production migration history.
- **Never Do:** Commit `.env` secrets or live API keys, trust client-submitted `organization_id` or unit totals without server recalculation, allow `GET` requests to mutate approval/PO state, or hard-delete audit logs.

---

## 8. Execution Roadmap (Post-PRD Approval)

| Phase                  | Target                                      | Key Deliverables                                                                                                                                                                                                               |
| ---------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Phase 0**            | Laravel 13 Alignment                        | Fresh Laravel 13 + Inertia React (TS) + shadcn/ui + MySQL setup (manual by user or automated upgrade), copy PRD to `docs/PRD.md`, migrate Milestone 1 Multi-Tenancy + RBAC + Scoped Visibility (`department_managers`) + i18n. |
| **Phase 1 (Week 2)**   | Master Data & Budget Guardrails             | CRUD Departments (multi-branch managers), Budgets + `BudgetGuardService` (row-locked `Committed`/`Spent`), Vendors, Optional `CatalogItem` CRUD, Visual Approval Rules Builder.                                                |
| **Phase 2 (Week 3)**   | PR & 1-Click Magic-Link Approval            | Hybrid PR form (`goods` vs `service`, catalog + free-text, live budget impact), Multi-Level Approval Engine, In-App Inbox, Email + WhatsApp/Slack Adapters, Public `/approve/{token}` mobile screen.                           |
| **Phase 3 (Week 4)**   | PO Conversion, PDF & Vendor Magic Link      | Auto-PO / Finance Vendor Assignment Queue, Atomic PO Numbering, Bilingual Branded PO PDF + QR, Zero-Login Vendor Magic Link (`/v/po/{token}`: Confirm PO + Upload Invoice).                                                    |
| **Phase 4 (Week 5)**   | GRN, Service Acceptance & 3-Way/2-Way Match | Partial/Full GRN (with Surat Jalan upload), Service Completion confirmation, Automated 3-Way & 2-Way Match Engine, Variance Override with Audit Log, Payment Tracking.                                                         |
| **Phase 5 (Week 6)**   | Dashboard, Exports & Audit Viewer           | Role-scoped Executive Dashboard, Accounting CSV/Excel export presets (Accurate/Jurnal/Xero/QuickBooks), Searchable Audit Log timeline.                                                                                         |
| **Phase 6 (Week 7–8)** | Self-Serve SaaS Launch & Hardening          | 1-Click Instant Demo Sandbox, Bilingual Marketing Landing Page, 14-Day Trial + Read-Only Expiry + `PlanQuotaService`, Dual-Gateway Billing Adapters (Midtrans IDR + Lemon Squeezy USD), Full Security & E2E Verification.      |
