export type GuideLocale = 'id' | 'en';

export type LocalizedText = {
    id: string;
    en: string;
};

export type GuideDeckId =
    | 'overview'
    | 'owner_admin'
    | 'requester'
    | 'approver'
    | 'finance';

export type GuidePermissionKey =
    | 'can_manage_master_data'
    | 'can_manage_approval_rules'
    | 'can_manage_organization'
    | 'can_manage_billing'
    | 'can_approve'
    | 'can_manage_finance';

export type GuideFlowIconKey =
    | 'building'
    | 'wallet'
    | 'file-plus'
    | 'check-square'
    | 'receipt'
    | 'package-check'
    | 'shield-check'
    | 'file-spreadsheet'
    | 'settings'
    | 'users'
    | 'credit-card'
    | 'smartphone'
    | 'layout-grid'
    | 'scale';

export type GuideFlowNode = {
    stepNumber: string;
    label: LocalizedText;
    caption: LocalizedText;
    icon: GuideFlowIconKey;
    targetSlideIndex: number;
};

export type GuideHotspot = {
    id: string;
    number: number;
    label: LocalizedText;
    description: LocalizedText;
};

export type GuideMockupKey =
    | 'flow'
    | 'budget_guardrail'
    | 'approval_magic_link'
    | 'po_vendor_portal'
    | 'match_and_export'
    | 'org_settings'
    | 'departments_rules'
    | 'team_audit'
    | 'billing_quota'
    | 'pr_hybrid_form'
    | 'pr_tracking'
    | 'grn_upload'
    | 'approval_inbox'
    | 'magic_link_mobile'
    | 'approver_dashboard'
    | 'finance_po_queue'
    | 'finance_match_override'
    | 'finance_export';

export type GuideSlide = {
    id: string;
    stepLabel: LocalizedText;
    roleBadge: LocalizedText;
    title: LocalizedText;
    summary: LocalizedText;
    mockupKey: GuideMockupKey;
    flowSteps?: GuideFlowNode[];
    hotspots?: GuideHotspot[];
    callout: {
        tone: 'info' | 'warning' | 'success';
        title: LocalizedText;
        body: LocalizedText;
    };
    actionHref?: string;
    actionLabel?: LocalizedText;
    tourHref?: string;
    requiredPermission?: GuidePermissionKey;
};

export type GuideDeck = {
    id: GuideDeckId;
    label: LocalizedText;
    shortLabel: LocalizedText;
    subtitle: LocalizedText;
    targetRoles: string[];
    slides: GuideSlide[];
};

export function pickText(text: LocalizedText, locale: string): string {
    return locale === 'en' ? text.en : text.id;
}

export function getDefaultDeckForRole(role?: string | null): GuideDeckId {
    switch (role) {
        case 'owner':
        case 'admin':
            return 'owner_admin';
        case 'finance':
            return 'finance';
        case 'approver':
            return 'approver';
        case 'requester':
            return 'requester';
        default:
            return 'overview';
    }
}

export const USER_GUIDE_DECKS: GuideDeck[] = [
    {
        id: 'overview',
        label: { id: 'Alur Umum', en: 'End-to-End Overview' },
        shortLabel: { id: 'Alur Umum', en: 'Overview' },
        subtitle: {
            id: 'Gambaran lengkap siklus pengadaan dari pengajuan hingga tutup buku akuntansi.',
            en: 'Full procurement lifecycle from purchase request to month-end accounting export.',
        },
        targetRoles: ['owner', 'admin', 'finance', 'approver', 'requester'],
        slides: [
            {
                id: 'overview-flow',
                stepLabel: { id: 'Peta Alur Sistem', en: 'System Flow Map' },
                roleBadge: { id: 'Semua Peran', en: 'All Roles' },
                title: {
                    id: 'Enam Tahap Kontrol Belanja di Pengadaan',
                    en: 'Six Stages of Spend Control in Pengadaan',
                },
                summary: {
                    id: 'Setiap pengeluaran berjalan dalam satu jejak terukur agar anggaran cabang dijaga sebelum uang keluar. Klik salah satu tahap di bawah untuk langsung melompat ke simulasinya.',
                    en: 'Every purchase moves through one auditable flow so branch budgets are protected before cash leaves. Click any stage below to jump straight to its mockup.',
                },
                mockupKey: 'flow',
                flowSteps: [
                    {
                        stepNumber: '01',
                        label: {
                            id: 'Master & Anggaran',
                            en: 'Master & Budgets',
                        },
                        caption: {
                            id: 'Owner / Admin / Finance',
                            en: 'Owner / Admin / Finance',
                        },
                        icon: 'wallet',
                        targetSlideIndex: 1,
                    },
                    {
                        stepNumber: '02',
                        label: { id: 'Ajukan PR', en: 'Submit PR' },
                        caption: {
                            id: 'Dana langsung ditahan',
                            en: 'Funds reserved live',
                        },
                        icon: 'file-plus',
                        targetSlideIndex: 1,
                    },
                    {
                        stepNumber: '03',
                        label: {
                            id: 'Persetujuan 1-Klik',
                            en: '1-Click Approval',
                        },
                        caption: {
                            id: 'Aplikasi atau Magic Link',
                            en: 'In-app or Magic Link',
                        },
                        icon: 'check-square',
                        targetSlideIndex: 2,
                    },
                    {
                        stepNumber: '04',
                        label: {
                            id: 'PO & Portal Vendor',
                            en: 'PO & Vendor Portal',
                        },
                        caption: {
                            id: 'PDF berlogo + QR',
                            en: 'Branded PDF + QR',
                        },
                        icon: 'receipt',
                        targetSlideIndex: 3,
                    },
                    {
                        stepNumber: '05',
                        label: { id: 'GRN / Jasa', en: 'GRN / Service' },
                        caption: {
                            id: 'Foto surat jalan',
                            en: 'Delivery proof photo',
                        },
                        icon: 'package-check',
                        targetSlideIndex: 4,
                    },
                    {
                        stepNumber: '06',
                        label: { id: 'Match & Export', en: 'Match & Export' },
                        caption: {
                            id: 'Kunci selisih & tutup buku',
                            en: 'Lock variance & close',
                        },
                        icon: 'file-spreadsheet',
                        targetSlideIndex: 4,
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Bukan Pengganti Software Akuntansi',
                        en: 'Built to Protect Before Accounting',
                    },
                    body: {
                        id: 'Pengadaan menjaga kontrol sebelum pembayaran terjadi, lalu mengekspor tagihan cocok langsung ke Accurate Online, Mekari Jurnal, Xero, atau QuickBooks.',
                        en: 'Pengadaan enforces budgets before money leaves, then exports matched bills directly to Accurate Online, Mekari Jurnal, Xero, or QuickBooks.',
                    },
                },
                actionHref: '/dashboard',
                actionLabel: { id: 'Buka Dasbor', en: 'Open Dashboard' },
                tourHref: '/dashboard?tour=1',
            },
            {
                id: 'overview-budget',
                stepLabel: { id: 'Tahap 1 & 2', en: 'Stages 1 & 2' },
                roleBadge: {
                    id: 'Pemohon & Keuangan',
                    en: 'Requester & Finance',
                },
                title: {
                    id: 'Guardrail Anggaran Real-Time Saat PR Diajukan',
                    en: 'Real-Time Budget Guardrail on PR Submission',
                },
                summary: {
                    id: 'Begitu Permintaan Beli (PR) dikirim, sistem mengunci baris anggaran di database dan langsung menahan dana sebagai Terikat (Committed). Sisa anggaran selalu akurat meski banyak staf mengajukan bersamaan.',
                    en: 'The moment a Purchase Request (PR) is submitted, the database locks the budget row and reserves funds as Committed. Remaining balances stay accurate under concurrent submissions.',
                },
                mockupKey: 'budget_guardrail',
                hotspots: [
                    {
                        id: 'bg-bar',
                        number: 1,
                        label: {
                            id: 'Bilah Segmen Anggaran',
                            en: 'Segmented Budget Bar',
                        },
                        description: {
                            id: 'Warna hijau menunjukkan dana Terpakai (Spent), warna amber menunjukkan dana Terikat (Committed) dari PR/PO berjalan.',
                            en: 'Pine shows Spent funds from matched bills; amber shows Committed funds held by active PRs and POs.',
                        },
                    },
                    {
                        id: 'bg-available',
                        number: 2,
                        label: {
                            id: 'Sisa Tersedia Live',
                            en: 'Live Available Balance',
                        },
                        description: {
                            id: 'Dihitung otomatis dari Alokasi dikurangi Terikat dan Terpakai. Jika PR dibatalkan atau ditolak, dana otomatis dilepas kembali.',
                            en: 'Calculated as Allocated minus Committed and Spent. If a PR is rejected or cancelled, reserved funds are released automatically.',
                        },
                    },
                    {
                        id: 'bg-policy',
                        number: 3,
                        label: {
                            id: 'Mode Peringatan vs Blokir Keras',
                            en: 'Warn vs Hard Block Mode',
                        },
                        description: {
                            id: 'Pemilik/Admin dapat memilih apakah pengajuan over-budget diberi tanda peringatan merah atau langsung diblokir total.',
                            en: 'Owners and Admins decide whether over-budget requests are flagged for escalation or blocked completely.',
                        },
                    },
                ],
                callout: {
                    tone: 'warning',
                    title: {
                        id: 'Anggaran Diperiksa Sebelum PO Terbit',
                        en: 'Budgets Are Checked Before PO Issuance',
                    },
                    body: {
                        id: 'Pastikan periode anggaran departemen sudah dibuat di menu Anggaran (Budget) agar staf melihat sisa dana aktual saat mengisi PR.',
                        en: 'Make sure an active department budget exists under Budgets so staff see accurate live headroom while filling out PRs.',
                    },
                },
                actionHref: '/budgets',
                actionLabel: { id: 'Buka Anggaran', en: 'Open Budgets' },
            },
            {
                id: 'overview-approval',
                stepLabel: { id: 'Tahap 3', en: 'Stage 3' },
                roleBadge: { id: 'Penyetuju & Admin', en: 'Approver & Admin' },
                title: {
                    id: 'Persetujuan Berjenjang & Tautan 1-Klik',
                    en: 'Multi-Level Approvals & 1-Click Magic Links',
                },
                summary: {
                    id: 'Aturan persetujuan menentukan siapa yang harus menyetujui berdasarkan cabang dan rentang nominal. Penyetuju bisa merespons dari menu Antrean Persetujuan atau tautan aman 1-klik di HP.',
                    en: 'Approval rules route each PR by branch and amount threshold. Approvers can decide inside Approval Inbox or from a secure 1-click mobile link without logging in.',
                },
                mockupKey: 'approval_magic_link',
                hotspots: [
                    {
                        id: 'ap-step',
                        number: 1,
                        label: {
                            id: 'Urutan Tahap Berjenjang',
                            en: 'Sequential Approval Chain',
                        },
                        description: {
                            id: 'Tahap 2 (mis. Finance atau Owner) baru menerima notifikasi setelah Tahap 1 (Manajer Cabang) menekan Setujui.',
                            en: 'Step 2 (such as Finance or Owner) is notified only after Step 1 (Branch Manager) approves.',
                        },
                    },
                    {
                        id: 'ap-magic',
                        number: 2,
                        label: {
                            id: 'Tautan 1-Klik Sekali Pakai',
                            en: 'Single-Use 1-Click Link',
                        },
                        description: {
                            id: 'Token HMAC berlaku 72 jam dan hangus otomatis setelah keputusan diambil agar tidak bisa disalahgunakan.',
                            en: 'Signed tokens expire after 72 hours and burn immediately once a decision is recorded.',
                        },
                    },
                    {
                        id: 'ap-self',
                        number: 3,
                        label: {
                            id: 'Proteksi Anti Self-Approval',
                            en: 'Anti Self-Approval Guard',
                        },
                        description: {
                            id: 'Sistem melarang pemohon menyetujui PR buatannya sendiri; jika manajer mengajukan PR, sistem otomatis mengalihkan ke penyetuju berikutnya.',
                            en: 'Requesters cannot approve their own PR; if a manager submits a PR, routing escalates automatically.',
                        },
                    },
                ],
                callout: {
                    tone: 'success',
                    title: {
                        id: 'PR Disetujui Langsung Siap Jadi PO',
                        en: 'Approved PRs Flow Straight to PO',
                    },
                    body: {
                        id: 'Jika vendor sudah dipilih di PR, sistem dapat menerbitkan PO otomatis. Jika belum, PR masuk antrean Finance untuk penentuan vendor.',
                        en: 'When a vendor is already selected on the PR, a PO can be issued automatically. Otherwise it queues for Finance to assign a supplier.',
                    },
                },
                actionHref: '/approvals',
                actionLabel: {
                    id: 'Buka Antrean Persetujuan',
                    en: 'Open Approval Inbox',
                },
            },
            {
                id: 'overview-po-vendor',
                stepLabel: { id: 'Tahap 4', en: 'Stage 4' },
                roleBadge: { id: 'Keuangan & Vendor', en: 'Finance & Vendor' },
                title: {
                    id: 'PO PDF Berlogo QR & Portal Vendor Tanpa Login',
                    en: 'Branded PO PDF with QR & Login-Free Vendor Portal',
                },
                summary: {
                    id: 'Setiap Pesanan Pembelian menghasilkan file PDF bilingual resmi berlogo perusahaan dan QR verifikasi. Vendor menerima tautan unik untuk mengonfirmasi jadwal kirim (ETA) dan mengunggah faktur tanpa membuat akun.',
                    en: 'Each Purchase Order generates a bilingual PDF with your company logo and verification QR. Vendors receive a unique link to confirm delivery ETAs and upload invoices without registering.',
                },
                mockupKey: 'po_vendor_portal',
                hotspots: [
                    {
                        id: 'po-pdf',
                        number: 1,
                        label: {
                            id: 'Unduh PDF PO Resmi',
                            en: 'Download Official PO PDF',
                        },
                        description: {
                            id: 'Dokumen PDF sudah memuat nomor PO, rincian pajak, logo perusahaan resolusi tajam, dan QR verifikasi.',
                            en: 'The generated PDF includes PO numbering, tax breakdown, crisp company logo, and a verification QR code.',
                        },
                    },
                    {
                        id: 'po-link',
                        number: 2,
                        label: {
                            id: 'Tautan Portal Vendor (/v/po)',
                            en: 'Vendor Portal Link (/v/po)',
                        },
                        description: {
                            id: 'Tautan aktif 30 hari bagi vendor untuk melihat PO, mengisi ETA pengiriman, dan mengunggah file PDF atau foto invoice.',
                            en: 'Active for 30 days so suppliers can inspect items, confirm delivery dates, and upload PDF or photo invoices.',
                        },
                    },
                    {
                        id: 'po-compress',
                        number: 3,
                        label: {
                            id: 'Kompresi Foto Otomatis',
                            en: 'Automatic Photo Compression',
                        },
                        description: {
                            id: 'Foto faktur dari kamera HP otomatis dikompresi di browser dan dibersihkan metadata EXIF-nya di server (total maks 25 MB).',
                            en: 'Phone camera photos are compressed in the browser and stripped of EXIF metadata on the server (25 MB batch limit).',
                        },
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Tautan Vendor Otomatis Nonaktif Saat PO Ditutup',
                        en: 'Vendor Link Locks Automatically on PO Close',
                    },
                    body: {
                        id: 'Begitu seluruh barang diterima dan pembayaran lunas, PO ditutup otomatis dan tautan vendor tidak lagi menerima unggahan baru.',
                        en: 'Once delivery is complete and payment is settled, the PO closes automatically and the vendor link rejects further uploads.',
                    },
                },
                actionHref: '/purchase-orders',
                actionLabel: {
                    id: 'Buka Pesanan Pembelian',
                    en: 'Open Purchase Orders',
                },
            },
            {
                id: 'overview-match-export',
                stepLabel: { id: 'Tahap 5 & 6', en: 'Stages 5 & 6' },
                roleBadge: { id: 'Tim & Keuangan', en: 'Team & Finance' },
                title: {
                    id: 'Pencocokan 3-Way Match Otomatis & Export Tutup Buku',
                    en: 'Automatic 3-Way Match & Month-End Export',
                },
                summary: {
                    id: 'Mesin pencocokan membandingkan qty serta harga antara PO, Penerimaan Barang (GRN), dan Invoice Vendor. Tagihan dengan selisih langsung dikunci pembayarannya hingga selesai atau di-override ber-audit.',
                    en: 'The match engine compares quantities and prices across PO, Goods Receipt (GRN), and Vendor Invoice. Mismatched bills stay payment-locked until resolved or overridden with an audit reason.',
                },
                mockupKey: 'match_and_export',
                hotspots: [
                    {
                        id: 'me-lock',
                        number: 1,
                        label: {
                            id: 'Kunci Pembayaran Otomatis',
                            en: 'Automatic Payment Lock',
                        },
                        description: {
                            id: 'Tombol Jadwalkan dan Tandai Lunas dikunci selama status masih Selisih Terdeteksi (Variance Detected).',
                            en: 'Schedule Payment and Mark as Paid remain locked while status is Variance Detected.',
                        },
                    },
                    {
                        id: 'me-override',
                        number: 2,
                        label: {
                            id: 'Override Selisih Ber-Audit',
                            en: 'Audited Finance Override',
                        },
                        description: {
                            id: 'Finance dapat membuka kunci secara sah dengan mengisi alasan wajib minimal 5 karakter yang direkam permanen di Log Audit.',
                            en: 'Finance can unlock payment legitimately with a mandatory reason recorded permanently in Audit Logs.',
                        },
                    },
                    {
                        id: 'me-export',
                        number: 3,
                        label: {
                            id: 'Export 4 Software Akuntansi',
                            en: '4-Format Accounting Export',
                        },
                        description: {
                            id: 'Unduh CSV UTF-8 atau Excel (.xls) siap import untuk Accurate Online, Mekari Jurnal, Xero, dan QuickBooks.',
                            en: 'Download UTF-8 CSV or Excel (.xls) mapped for Accurate Online, Mekari Jurnal, Xero, and QuickBooks.',
                        },
                    },
                ],
                callout: {
                    tone: 'success',
                    title: {
                        id: 'Barang Pakai 3-Way Match, Jasa Pakai 2-Way Match',
                        en: '3-Way Match for Goods, 2-Way for Services',
                    },
                    body: {
                        id: 'Untuk pembelian Jasa (tanpa surat jalan fisik), cukup klik Konfirmasi Selesai Jasa pada halaman detail PO agar 2-Way Match langsung Cocok.',
                        en: 'For Service purchases with no physical delivery note, confirm service completion on the PO detail page to pass 2-Way Match.',
                    },
                },
                actionHref: '/invoices',
                actionLabel: {
                    id: 'Buka Invoice & 3-Way Match',
                    en: 'Open Invoices & Match',
                },
            },
        ],
    },
    {
        id: 'owner_admin',
        label: { id: 'Pemilik & Admin', en: 'Owner & Admin' },
        shortLabel: { id: 'Owner & Admin', en: 'Owner & Admin' },
        subtitle: {
            id: 'Pengaturan perusahaan, struktur cabang, aturan persetujuan, tim, log audit, dan langganan.',
            en: 'Company settings, branch budgets, approval matrices, team invites, audit logs, and billing.',
        },
        targetRoles: ['owner', 'admin'],
        slides: [
            {
                id: 'oa-flow',
                stepLabel: { id: 'Peta Peran', en: 'Role Workflow' },
                roleBadge: { id: 'Pemilik & Admin', en: 'Owner & Admin' },
                title: {
                    id: 'Fondasi Kontrol Organisasi untuk Pemilik & Admin',
                    en: 'Governance Foundation for Owners & Admins',
                },
                summary: {
                    id: 'Siapkan identitas perusahaan, departemen, anggaran, dan aturan persetujuan sekali di awal agar seluruh operasional belanja berjalan tertib tanpa intervensi manual terus-menerus.',
                    en: 'Configure company profile, branches, budgets, and approval rules once upfront so daily purchasing runs smoothly without constant manual chasing.',
                },
                mockupKey: 'flow',
                flowSteps: [
                    {
                        stepNumber: '01',
                        label: {
                            id: 'Pengaturan & Logo',
                            en: 'Settings & Logo',
                        },
                        caption: {
                            id: 'Pajak, toleransi, mode limit',
                            en: 'Tax, tolerance, guardrail',
                        },
                        icon: 'settings',
                        targetSlideIndex: 1,
                    },
                    {
                        stepNumber: '02',
                        label: {
                            id: 'Cabang & Aturan',
                            en: 'Branches & Rules',
                        },
                        caption: {
                            id: 'Manajer & jenjang nominal',
                            en: 'Managers & thresholds',
                        },
                        icon: 'building',
                        targetSlideIndex: 2,
                    },
                    {
                        stepNumber: '03',
                        label: {
                            id: 'Tim & Log Audit',
                            en: 'Team & Audit Logs',
                        },
                        caption: {
                            id: 'Undang peran & pantau diff',
                            en: 'Invite roles & review diffs',
                        },
                        icon: 'users',
                        targetSlideIndex: 3,
                    },
                    {
                        stepNumber: '04',
                        label: { id: 'Billing (Owner)', en: 'Billing (Owner)' },
                        caption: {
                            id: 'Kuota & aktivasi paket',
                            en: 'Quotas & plan upgrade',
                        },
                        icon: 'credit-card',
                        targetSlideIndex: 4,
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Perbedaan Akses Pemilik (Owner) vs Admin',
                        en: 'Owner vs Admin Permission Boundary',
                    },
                    body: {
                        id: 'Pemilik dan Admin memiliki akses manajemen yang sama untuk Master Data, Aturan, Tim, dan Log Audit. Khusus perubahan paket serta pembayaran di menu Paket & Billing hanya dapat dilakukan oleh Pemilik (Owner).',
                        en: 'Owners and Admins share full access to Master Data, Rules, Team, and Audit Logs. Only the Company Owner can change or pay for plans under Plans & Billing.',
                    },
                },
                actionHref: '/org-settings',
                actionLabel: {
                    id: 'Buka Pengaturan Perusahaan',
                    en: 'Open Organization Settings',
                },
                requiredPermission: 'can_manage_organization',
            },
            {
                id: 'oa-settings',
                stepLabel: { id: 'Langkah 1', en: 'Step 1' },
                roleBadge: { id: 'Pemilik & Admin', en: 'Owner & Admin' },
                title: {
                    id: 'Atur Logo PO, Mode Guardrail & Toleransi Harga',
                    en: 'Configure PO Logo, Guardrail Mode & Price Tolerance',
                },
                summary: {
                    id: 'Di menu Pengaturan Perusahaan, unggah logo resmi untuk kop PDF PO dan tentukan dua aturan penjaga utama: kebijakan saat anggaran terlewati serta batas toleransi selisih harga invoice.',
                    en: 'In Organization Settings, upload your official PO letterhead logo and define two core guardrails: over-budget enforcement mode and invoice unit-price tolerance.',
                },
                mockupKey: 'org_settings',
                hotspots: [
                    {
                        id: 'os-logo',
                        number: 1,
                        label: {
                            id: 'Unggah Logo PO Aman',
                            en: 'Secure PO Logo Upload',
                        },
                        description: {
                            id: 'Logo otomatis dioptimalkan ke WebP (tampilan web) dan PNG (PDF PO), serta disimpan di penyimpanan privat per perusahaan.',
                            en: 'Logos are automatically converted to WebP for web display and PNG for PDF POs inside tenant-isolated private storage.',
                        },
                    },
                    {
                        id: 'os-mode',
                        number: 2,
                        label: {
                            id: 'Kebijakan Batas Anggaran',
                            en: 'Budget Enforcement Policy',
                        },
                        description: {
                            id: 'Pilih Peringatan (boleh diajukan dengan tanda merah over-budget) atau Blokir Keras (ditolak sistem saat dana kurang).',
                            en: 'Choose Soft Warning (submit with red over-budget flag) or Hard Block (prevent submission when headroom is exceeded).',
                        },
                    },
                    {
                        id: 'os-tol',
                        number: 3,
                        label: {
                            id: 'Toleransi Harga Invoice (%)',
                            en: 'Invoice Price Tolerance (%)',
                        },
                        description: {
                            id: 'Misal 2%: kenaikan harga satuan di bawah 2% tetap dianggap Cocok, di atas 2% otomatis ditahan sebagai Selisih.',
                            en: 'For example at 2%, unit price deltas within 2% pass automatically while larger increases lock payment.',
                        },
                    },
                ],
                callout: {
                    tone: 'warning',
                    title: {
                        id: 'Format File Logo yang Didukung',
                        en: 'Supported Logo File Formats',
                    },
                    body: {
                        id: 'Gunakan gambar JPG, PNG, atau WebP (maks 5 MB). Demi keamanan XSS, file SVG ditolak otomatis oleh sistem.',
                        en: 'Upload JPG, PNG, or WebP images (up to 5 MB). For XSS safety, SVG uploads are rejected automatically.',
                    },
                },
                actionHref: '/org-settings',
                actionLabel: {
                    id: 'Buka Pengaturan Perusahaan',
                    en: 'Open Org Settings',
                },
                requiredPermission: 'can_manage_organization',
            },
            {
                id: 'oa-rules',
                stepLabel: { id: 'Langkah 2', en: 'Step 2' },
                roleBadge: { id: 'Pemilik & Admin', en: 'Owner & Admin' },
                title: {
                    id: 'Susun Departemen, Anggaran & Aturan Persetujuan',
                    en: 'Set Up Departments, Budgets & Approval Rules',
                },
                summary: {
                    id: 'Buat daftar cabang/departemen beserta manajer penanggung jawab (satu manajer boleh membawahi beberapa cabang), isi anggaran periode berjalan, lalu susun jenjang persetujuan berdasarkan nominal.',
                    en: 'Create branches with primary and additional managers (one manager can oversee multiple branches), fund active periods, then configure amount-based approval steps.',
                },
                mockupKey: 'departments_rules',
                hotspots: [
                    {
                        id: 'dr-dept',
                        number: 1,
                        label: {
                            id: 'Manajer Multi-Cabang',
                            en: 'Multi-Branch Managers',
                        },
                        description: {
                            id: 'Gunakan kolom Manajer Utama dan Manajer Tambahan di menu Departemen & Cabang agar persetujuan tetap lancar saat salah satu cuti.',
                            en: 'Assign Primary and Additional Managers under Departments so approvals never stall when someone is away.',
                        },
                    },
                    {
                        id: 'dr-tier',
                        number: 2,
                        label: {
                            id: 'Ambang Nominal Berlapis',
                            en: 'Tiered Amount Thresholds',
                        },
                        description: {
                            id: 'Contoh: PR di bawah Rp 5 Jt cukup Manajer Cabang; PR >= Rp 5 Jt lanjut ke Finance; PR >= Rp 25 Jt butuh persetujuan Owner.',
                            en: 'Example: PRs under Rp 5M need Branch Manager; Rp 5M+ add Finance; Rp 25M+ require Owner sign-off.',
                        },
                    },
                    {
                        id: 'dr-scope',
                        number: 3,
                        label: {
                            id: 'Aturan Global vs Khusus Cabang',
                            en: 'Global vs Branch-Specific Rules',
                        },
                        description: {
                            id: 'Biarkan Departemen kosong untuk aturan seluruh perusahaan, atau pilih cabang tertentu untuk kebijakan khusus.',
                            en: 'Leave Department blank for company-wide rules, or target a specific branch for custom limits.',
                        },
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Aturan Berlaku untuk PR Baru',
                        en: 'Rules Apply to New Submissions',
                    },
                    body: {
                        id: 'Perubahan aturan persetujuan tidak mengganggu PR yang sedang berjalan; setiap PR menyimpan snapshot tahapan persetujuannya sendiri.',
                        en: 'Editing rules never disrupts in-flight PRs because each submitted PR locks its own approval chain snapshot.',
                    },
                },
                actionHref: '/approval-rules',
                actionLabel: {
                    id: 'Buka Aturan Persetujuan',
                    en: 'Open Approval Rules',
                },
                requiredPermission: 'can_manage_approval_rules',
            },
            {
                id: 'oa-team-audit',
                stepLabel: { id: 'Langkah 3', en: 'Step 3' },
                roleBadge: { id: 'Pemilik & Admin', en: 'Owner & Admin' },
                title: {
                    id: 'Undang Anggota Tim & Tinjau Log Audit Permanen',
                    en: 'Invite Team Members & Review Permanent Audit Logs',
                },
                summary: {
                    id: 'Kelola peran setiap anggota di menu Tim & Undangan. Seluruh aksi penting seperti persetujuan, override selisih, dan pembayaran tercatat permanen di Log Audit dengan perbandingan nilai lama dan baru.',
                    en: 'Assign roles under Team & Invites. Every sensitive event including approvals, variance overrides, and payments is recorded permanently in Audit Logs with old-vs-new payload diffs.',
                },
                mockupKey: 'team_audit',
                hotspots: [
                    {
                        id: 'ta-invite',
                        number: 1,
                        label: {
                            id: 'Undangan Email & Penugasan Role',
                            en: 'Email Invites & Role Assignment',
                        },
                        description: {
                            id: 'Pilih role tepat (Pemohon, Penyetuju, Keuangan, Admin, Pemilik) agar menu dan data tiap staf selalu relevan dan aman.',
                            en: 'Assign the exact role (Requester, Approver, Finance, Admin, Owner) to enforce least-privilege visibility.',
                        },
                    },
                    {
                        id: 'ta-readonly',
                        number: 2,
                        label: {
                            id: 'Permanen & Tidak Dapat Dihapus',
                            en: 'Append-Only & Immutable',
                        },
                        description: {
                            id: 'Log Audit hanya bisa dibaca (Read-Only) oleh Pemilik dan Admin serta bebas manipulasi untuk kebutuhan pemeriksaan internal.',
                            en: 'Audit Logs are strictly read-only for Owners and Admins so compliance trails cannot be altered.',
                        },
                    },
                    {
                        id: 'ta-diff',
                        number: 3,
                        label: {
                            id: 'Inspeksi Perubahan (Diff)',
                            en: 'Payload Diff Inspector',
                        },
                        description: {
                            id: 'Klik Lihat Perubahan pada baris log untuk memeriksa Nilai Lama vs Nilai Baru beserta aktor dan alamat IP.',
                            en: 'Click View Changes on any row to compare Previous vs New values along with actor and IP address.',
                        },
                    },
                ],
                callout: {
                    tone: 'success',
                    title: {
                        id: 'Filter Cepat Saat Audit Bulanan',
                        en: 'Fast Filtering for Monthly Audits',
                    },
                    body: {
                        id: 'Gunakan filter rentang tanggal dan jenis event (mis. invoice.overridden atau invoice.paid) untuk meninjau pengecualian dalam hitungan detik.',
                        en: 'Filter by date range and event type (such as invoice.overridden or invoice.paid) to review exceptions in seconds.',
                    },
                },
                actionHref: '/audit-logs',
                actionLabel: { id: 'Buka Log Audit', en: 'Open Audit Logs' },
                requiredPermission: 'can_manage_organization',
            },
            {
                id: 'oa-billing',
                stepLabel: { id: 'Langkah 4', en: 'Step 4' },
                roleBadge: { id: 'Khusus Pemilik (Owner)', en: 'Owner Only' },
                title: {
                    id: 'Pantau Kuota Paket & Aktivasi Langganan',
                    en: 'Monitor Plan Quotas & Subscription Billing',
                },
                summary: {
                    id: 'Halaman Paket & Billing menampilkan sisa masa uji coba 14 hari, pemakaian kuota (anggota, departemen, PO bulanan), serta pilihan aktivasi via Midtrans (IDR) atau Lemon Squeezy (USD).',
                    en: 'Plans & Billing tracks your 14-day trial countdown, live quota usage (members, branches, monthly POs), and upgrades via Midtrans (IDR) or Lemon Squeezy (USD).',
                },
                mockupKey: 'billing_quota',
                hotspots: [
                    {
                        id: 'bq-meter',
                        number: 1,
                        label: {
                            id: 'Meter Kuota Bulan Berjalan',
                            en: 'Live Period Quota Meters',
                        },
                        description: {
                            id: 'Bilah otomatis berubah amber di >= 80% dan merah saat batas tercapai agar Pemilik bisa upgrade sebelum operasional terhenti.',
                            en: 'Meters shift amber at >= 80% and crimson at limit so Owners can upgrade before hitting caps.',
                        },
                    },
                    {
                        id: 'bq-currency',
                        number: 2,
                        label: {
                            id: 'Dual Gateway IDR / USD',
                            en: 'Dual IDR / USD Gateways',
                        },
                        description: {
                            id: 'Pilih IDR untuk QRIS & Virtual Account Midtrans, atau USD untuk Kartu Kredit & PayPal via Lemon Squeezy.',
                            en: 'Select IDR for Midtrans QRIS and Virtual Accounts, or USD for Card and PayPal via Lemon Squeezy.',
                        },
                    },
                    {
                        id: 'bq-readonly',
                        number: 3,
                        label: {
                            id: 'Keamanan Mode Baca Saja',
                            en: 'Safe Post-Trial Read-Only Mode',
                        },
                        description: {
                            id: 'Jika masa uji coba habis, seluruh data historis dan Export Akuntansi tetap terbuka; hanya pengajuan baru yang dikunci sementara.',
                            en: 'When a trial expires, all historical records and Accounting Exports stay accessible; only new write actions pause.',
                        },
                    },
                ],
                callout: {
                    tone: 'warning',
                    title: {
                        id: 'Akses Pembayaran Khusus Pemilik',
                        en: 'Billing Checkout Is Owner-Only',
                    },
                    body: {
                        id: 'Admin dapat melihat halaman Paket & Billing, namun tombol aktivasi/upgrade hanya aktif untuk akun dengan role Pemilik (Owner).',
                        en: 'Admins can view quota usage on the Billing page, while plan activation buttons are enabled strictly for the Owner role.',
                    },
                },
                actionHref: '/billing',
                actionLabel: {
                    id: 'Buka Paket & Billing',
                    en: 'Open Plans & Billing',
                },
                requiredPermission: 'can_manage_organization',
            },
        ],
    },
    {
        id: 'requester',
        label: { id: 'Pemohon (Staf)', en: 'Requester (Staff)' },
        shortLabel: { id: 'Pemohon', en: 'Requester' },
        subtitle: {
            id: 'Cara membuat Permintaan Beli (PR), mengecek sisa anggaran, dan mencatat penerimaan barang/jasa.',
            en: 'How to submit Purchase Requests, check live branch budget headroom, and record goods or service receipts.',
        },
        targetRoles: ['requester'],
        slides: [
            {
                id: 'req-flow',
                stepLabel: { id: 'Peta Peran', en: 'Role Workflow' },
                roleBadge: { id: 'Pemohon (Staf)', en: 'Requester (Staff)' },
                title: {
                    id: 'Alur Kerja Harian Staf Pemohon',
                    en: 'Daily Workflow for Staff Requesters',
                },
                summary: {
                    id: 'Pemohon tidak perlu lagi mengirim pesan ke grup WhatsApp atau menebak sisa anggaran cabang. Ikuti 3 langkah ringkas dari pengajuan PR hingga pencatatan barang datang.',
                    en: 'Requesters no longer chase approvals in chat groups or guess remaining budgets. Follow 3 quick steps from creating a PR to confirming delivery.',
                },
                mockupKey: 'flow',
                flowSteps: [
                    {
                        stepNumber: '01',
                        label: { id: 'Isi PR Baru', en: 'Create New PR' },
                        caption: {
                            id: 'Barang Fisik atau Jasa',
                            en: 'Goods or Services',
                        },
                        icon: 'file-plus',
                        targetSlideIndex: 1,
                    },
                    {
                        stepNumber: '02',
                        label: { id: 'Kirim & Pantau', en: 'Submit & Track' },
                        caption: {
                            id: 'Lihat status penyetuju',
                            en: 'Track approval steps',
                        },
                        icon: 'check-square',
                        targetSlideIndex: 2,
                    },
                    {
                        stepNumber: '03',
                        label: {
                            id: 'Catat GRN / Jasa',
                            en: 'Record GRN / Service',
                        },
                        caption: {
                            id: 'Unggah foto surat jalan',
                            en: 'Upload delivery proof',
                        },
                        icon: 'package-check',
                        targetSlideIndex: 3,
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Tersedia untuk Barang Fisik & Pembelian Jasa',
                        en: 'Supports Both Physical Goods & Services',
                    },
                    body: {
                        id: 'Anda dapat memakai Katalog Item agar harga konsisten, atau mengetik bebas item non-katalog beserta estimasi harga dan tautan referensi.',
                        en: 'Pick standardized items from the Item Catalog or type custom free-text items with estimated unit pricing.',
                    },
                },
                actionHref: '/purchase-requests/create',
                actionLabel: { id: 'Buat PR Baru', en: 'Create New PR' },
                tourHref: '/purchase-requests/create?tour=1',
            },
            {
                id: 'req-create-pr',
                stepLabel: { id: 'Langkah 1', en: 'Step 1' },
                roleBadge: { id: 'Pemohon (Staf)', en: 'Requester (Staff)' },
                title: {
                    id: 'Buat Permintaan Beli (PR) dengan Guardrail Anggaran',
                    en: 'Create a Hybrid Purchase Request with Live Guardrail',
                },
                summary: {
                    id: 'Buka menu Permintaan Beli (PR) lalu klik Buat PR Baru. Pilih tipe Barang Fisik atau Jasa, tentukan cabang, masukkan rincian item, dan perhatikan bilah sisa anggaran sebelum menekan Ajukan.',
                    en: 'Open Purchase Requests and click Create PR. Choose Physical Goods or Services, select your branch, enter line items, and check the live remaining budget bar before submitting.',
                },
                mockupKey: 'pr_hybrid_form',
                hotspots: [
                    {
                        id: 'pr-type',
                        number: 1,
                        label: {
                            id: 'Pilih Tipe Barang vs Jasa',
                            en: 'Goods vs Service Toggle',
                        },
                        description: {
                            id: 'Barang Fisik akan melalui Penerimaan Barang (GRN) + 3-Way Match; Jasa cukup Konfirmasi Selesai Jasa + 2-Way Match.',
                            en: 'Physical Goods require GRN + 3-Way Match; Services use Service Completion Confirmation + 2-Way Match.',
                        },
                    },
                    {
                        id: 'pr-catalog',
                        number: 2,
                        label: {
                            id: 'Katalog Opsional atau Ketik Bebas',
                            en: 'Optional Catalog or Free Text',
                        },
                        description: {
                            id: 'Memilih item dari katalog langsung mengisi satuan dan harga standar; Anda tetap bebas mengetik item baru jika belum ada di katalog.',
                            en: 'Selecting a catalog item autofills unit and reference price; free-text entries remain supported anytime.',
                        },
                    },
                    {
                        id: 'pr-guard',
                        number: 3,
                        label: {
                            id: 'Bilah Sisa Anggaran Real-Time',
                            en: 'Live Budget Remaining Bar',
                        },
                        description: {
                            id: 'Total PR langsung dibandingkan dengan sisa anggaran cabang sebelum tombol Ajukan PR ditekan.',
                            en: 'Your PR total is compared immediately against branch headroom before you submit.',
                        },
                    },
                ],
                callout: {
                    tone: 'warning',
                    title: {
                        id: 'Simpan Draft vs Ajukan PR',
                        en: 'Save Draft vs Submit PR',
                    },
                    body: {
                        id: 'Menyimpan sebagai Draft belum menahan anggaran dan belum mengirim notifikasi. Klik Ajukan PR jika rincian sudah siap diproses manajer.',
                        en: 'Saving a Draft does not reserve budget or notify approvers. Click Submit PR when your request is ready for review.',
                    },
                },
                actionHref: '/purchase-requests/create',
                actionLabel: {
                    id: 'Buka Form Buat PR',
                    en: 'Open Create PR Form',
                },
                tourHref: '/purchase-requests/create?tour=1',
            },
            {
                id: 'req-track',
                stepLabel: { id: 'Langkah 2', en: 'Step 2' },
                roleBadge: { id: 'Pemohon (Staf)', en: 'Requester (Staff)' },
                title: {
                    id: 'Pantau Status Persetujuan & Gunakan Duplikasi PR',
                    en: 'Track Approval Progress & Duplicate Repeat Orders',
                },
                summary: {
                    id: 'Di daftar Permintaan Beli (PR), Anda dapat melihat siapa penyetuju yang sedang aktif, membaca alasan jika ditolak, membatalkan PR yang belum diproses, atau menduplikasi PR rutin bulan lalu dalam 1 klik.',
                    en: 'Inside Purchase Requests, see which approver is currently reviewing, read rejection notes, cancel unneeded drafts, or duplicate recurring monthly PRs in one click.',
                },
                mockupKey: 'pr_tracking',
                hotspots: [
                    {
                        id: 'pt-status',
                        number: 1,
                        label: {
                            id: 'Badge Status Real-Time',
                            en: 'Live Status Badges',
                        },
                        description: {
                            id: 'Pantau pergerakan status dari Draft, Menunggu Persetujuan, Disetujui, hingga terbit nomor PO.',
                            en: 'Track lifecycle status from Draft, Pending Approval, Approved, through PO issuance.',
                        },
                    },
                    {
                        id: 'pt-dup',
                        number: 2,
                        label: {
                            id: 'Tombol Duplikasi PR',
                            en: 'Duplicate PR Button',
                        },
                        description: {
                            id: 'Ideal untuk belanja rutin mingguan/bulanan: seluruh baris item disalin menjadi Draft baru tanpa mengetik ulang.',
                            en: 'Ideal for recurring weekly or monthly restocks: copies all line items into a fresh Draft instantly.',
                        },
                    },
                    {
                        id: 'pt-po-link',
                        number: 3,
                        label: {
                            id: 'Tautan Langsung ke PO',
                            en: 'Direct Link to Issued PO',
                        },
                        description: {
                            id: 'Begitu PO diterbitkan, nomor PO muncul di detail PR sehingga Anda bisa memantau ETA pengiriman vendor.',
                            en: 'Once issued, the PO number appears on the PR detail page so you can check vendor delivery ETA.',
                        },
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Pembatalan PR Melepas Dana Terikat',
                        en: 'Cancelling a PR Releases Committed Funds',
                    },
                    body: {
                        id: 'Jika pembelian batal sebelum PO diterbitkan, klik Batalkan PR agar anggaran cabang langsung kembali tersedia.',
                        en: 'If a purchase is no longer needed before PO issuance, cancel the PR so branch funds return to Available.',
                    },
                },
                actionHref: '/purchase-requests',
                actionLabel: {
                    id: 'Buka Daftar PR',
                    en: 'Open Purchase Requests',
                },
            },
            {
                id: 'req-grn',
                stepLabel: { id: 'Langkah 3', en: 'Step 3' },
                roleBadge: { id: 'Pemohon (Staf)', en: 'Requester (Staff)' },
                title: {
                    id: 'Catat Penerimaan Barang (GRN) atau Konfirmasi Jasa',
                    en: 'Record Goods Receipt (GRN) or Confirm Service Completion',
                },
                summary: {
                    id: 'Saat barang tiba di cabang atau pekerjaan jasa selesai, catat jumlah aktual yang diterima di detail PO atau menu Penerimaan (GRN) dan unggah foto surat jalan. Data ini menjadi dasar Finance membuka pembayaran vendor.',
                    en: 'When goods arrive on site or a service finishes, log the exact received quantity on the PO or Goods Receipts screen and attach the delivery note photo so Finance can clear payment.',
                },
                mockupKey: 'grn_upload',
                hotspots: [
                    {
                        id: 'grn-qty',
                        number: 1,
                        label: {
                            id: 'Input Qty Parsial Anti Over-Delivery',
                            en: 'Partial Qty Entry (Anti Over-Delivery)',
                        },
                        description: {
                            id: 'Jika vendor mengirim 80 kg dari pesanan 100 kg, cukup catat 80 kg dulu; sisa 20 kg dicatat pada GRN berikutnya.',
                            en: 'If a vendor delivers 80 kg of a 100 kg order, record 80 kg now and log the remaining 20 kg when it arrives.',
                        },
                    },
                    {
                        id: 'grn-photo',
                        number: 2,
                        label: {
                            id: 'Unggah Foto Surat Jalan / BAST',
                            en: 'Delivery Note / Proof Photo Upload',
                        },
                        description: {
                            id: 'Foto langsung dikompresi ringan di browser (WebP) sehingga hemat kuota di HP lapangan.',
                            en: 'Camera photos are compressed automatically to WebP in your browser for fast mobile uploads.',
                        },
                    },
                    {
                        id: 'grn-svc',
                        number: 3,
                        label: {
                            id: 'Tombol Konfirmasi Jasa',
                            en: 'Service Completion Button',
                        },
                        description: {
                            id: 'Khusus PO bertipe Jasa, klik Konfirmasi Pekerjaan Selesai dengan lampiran BAST atau foto hasil pekerjaan.',
                            en: 'For Service POs, click Confirm Service Completed and attach the sign-off document or completion photo.',
                        },
                    },
                ],
                callout: {
                    tone: 'success',
                    title: {
                        id: 'Jangan Lupa Catat GRN Saat Barang Datang',
                        en: 'Always Record GRN Upon Arrival',
                    },
                    body: {
                        id: 'Tanpa GRN atau konfirmasi jasa, invoice vendor akan tertahan otomatis oleh mesin 3-Way / 2-Way Match.',
                        en: 'Without a recorded GRN or service confirmation, the vendor invoice stays automatically locked by the match engine.',
                    },
                },
                actionHref: '/goods-receipts',
                actionLabel: {
                    id: 'Buka Penerimaan (GRN)',
                    en: 'Open Goods Receipts',
                },
            },
        ],
    },
    {
        id: 'approver',
        label: { id: 'Penyetuju (Manajer)', en: 'Approver (Manager)' },
        shortLabel: { id: 'Penyetuju', en: 'Approver' },
        subtitle: {
            id: 'Cara meninjau Antrean Persetujuan, memakai tautan 1-klik dari HP, dan memantau anggaran cabang.',
            en: 'How to review the Approval Inbox, decide via 1-click mobile links, and monitor branch budgets.',
        },
        targetRoles: ['approver'],
        slides: [
            {
                id: 'apv-flow',
                stepLabel: { id: 'Peta Peran', en: 'Role Workflow' },
                roleBadge: {
                    id: 'Penyetuju (Manajer)',
                    en: 'Approver (Manager)',
                },
                title: {
                    id: 'Alur Persetujuan Cepat Tanpa Macet di Chat',
                    en: 'Fast Spend Approvals Without Chat Bottlenecks',
                },
                summary: {
                    id: 'Penyetuju hanya melihat pengajuan yang benar-benar menunggu gilirannya, lengkap dengan konteks sisa anggaran dan tanda over-budget sebelum memutuskan.',
                    en: 'Approvers see only requests actively awaiting their turn, complete with branch budget context and over-budget flags before deciding.',
                },
                mockupKey: 'flow',
                flowSteps: [
                    {
                        stepNumber: '01',
                        label: { id: 'Cek Antrean', en: 'Check Inbox' },
                        caption: {
                            id: 'Badge angka di sidebar',
                            en: 'Live sidebar count badge',
                        },
                        icon: 'check-square',
                        targetSlideIndex: 1,
                    },
                    {
                        stepNumber: '02',
                        label: {
                            id: 'Keputusan 1-Klik',
                            en: '1-Click Decision',
                        },
                        caption: {
                            id: 'Dari HP tanpa login',
                            en: 'Mobile link without login',
                        },
                        icon: 'smartphone',
                        targetSlideIndex: 2,
                    },
                    {
                        stepNumber: '03',
                        label: { id: 'Pantau Cabang', en: 'Monitor Branches' },
                        caption: {
                            id: 'Utilisasi multi-cabang',
                            en: 'Multi-branch utilization',
                        },
                        icon: 'layout-grid',
                        targetSlideIndex: 3,
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Hanya Muncul Saat Giliran Anda Aktif',
                        en: 'Only Surfaces When It Is Your Turn',
                    },
                    body: {
                        id: 'Pada persetujuan berjenjang (mis. 2 tahap), PR tidak memenuhi antrean Anda sebelum tahap sebelumnya selesai menyetujui.',
                        en: 'In multi-step chains, a PR only enters your inbox once all preceding approval steps are completed.',
                    },
                },
                actionHref: '/approvals',
                actionLabel: {
                    id: 'Buka Antrean Persetujuan',
                    en: 'Open Approval Inbox',
                },
            },
            {
                id: 'apv-inbox',
                stepLabel: { id: 'Langkah 1', en: 'Step 1' },
                roleBadge: {
                    id: 'Penyetuju (Manajer)',
                    en: 'Approver (Manager)',
                },
                title: {
                    id: 'Tinjau Antrean Persetujuan & Tanda Over-Budget',
                    en: 'Review Approval Inbox & Over-Budget Indicators',
                },
                summary: {
                    id: 'Angka pada menu Antrean Persetujuan di sidebar menunjukkan jumlah PR yang menunggu tindakan Anda saat ini. Periksa rincian item, catatan pemohon, serta tanda Over-Budget sebelum menyetujui atau menolak.',
                    en: 'The counter badge on Approval Inbox shows how many PRs await your decision right now. Inspect line items, requester notes, and any Over-Budget warning before approving or rejecting.',
                },
                mockupKey: 'approval_inbox',
                hotspots: [
                    {
                        id: 'ai-badge',
                        number: 1,
                        label: {
                            id: 'Penanda Over-Budget Merah',
                            en: 'Red Over-Budget Flag',
                        },
                        description: {
                            id: 'Menandakan total PR melampaui sisa anggaran cabang. Anda dapat menanyakan justifikasi atau langsung menolak dengan catatan.',
                            en: 'Signals that the PR exceeds remaining branch funds. Review justification or reject with a reason.',
                        },
                    },
                    {
                        id: 'ai-note',
                        number: 2,
                        label: {
                            id: 'Catatan Keputusan',
                            en: 'Decision Comment Field',
                        },
                        description: {
                            id: 'Opsional saat menyetujui, namun sangat disarankan (wajib diisi) saat menolak agar pemohon tahu bagian yang harus diperbaiki.',
                            en: 'Optional when approving, and required when rejecting so requesters know what to revise.',
                        },
                    },
                    {
                        id: 'ai-actions',
                        number: 3,
                        label: {
                            id: 'Tombol Setujui & Tolak',
                            en: 'Approve & Reject Controls',
                        },
                        description: {
                            id: 'Setiap keputusan langsung dicatat di Log Audit lengkap dengan waktu, aktor, dan catatan.',
                            en: 'Every decision is written immediately to the Audit Trail with timestamp, actor, and comment.',
                        },
                    },
                ],
                callout: {
                    tone: 'warning',
                    title: {
                        id: 'Menolak PR Otomatis Mengembalikan Anggaran',
                        en: 'Rejecting a PR Releases Budget Immediately',
                    },
                    body: {
                        id: 'Saat PR ditolak, dana yang sebelumnya berstatus Terikat (Committed) langsung dilepas kembali ke saldo Tersedia cabang.',
                        en: 'When you reject a PR, funds previously held as Committed immediately return to the branch Available balance.',
                    },
                },
                actionHref: '/approvals',
                actionLabel: {
                    id: 'Buka Antrean Persetujuan',
                    en: 'Open Approval Inbox',
                },
            },
            {
                id: 'apv-magic',
                stepLabel: { id: 'Langkah 2', en: 'Step 2' },
                roleBadge: {
                    id: 'Penyetuju (Manajer)',
                    en: 'Approver (Manager)',
                },
                title: {
                    id: 'Setujui atau Tolak 1-Klik dari HP (Tanpa Login)',
                    en: 'Approve or Reject in 1 Click from Mobile (No Login)',
                },
                summary: {
                    id: 'Saat sedang di luar kantor, klik tautan persetujuan yang dikirim lewat Email, WhatsApp, atau Slack. Halaman ringkas langsung menampilkan rincian PR, sisa anggaran, dan tombol Setujui/Tolak ramah jempol.',
                    en: 'When away from your desk, open the approval link sent via Email, WhatsApp, or Slack. The mobile-friendly screen displays PR items, remaining budget, and thumb-friendly Approve/Reject actions.',
                },
                mockupKey: 'magic_link_mobile',
                hotspots: [
                    {
                        id: 'ml-summary',
                        number: 1,
                        label: {
                            id: 'Ringkasan Nominal & Cabang',
                            en: 'Amount & Branch Summary',
                        },
                        description: {
                            id: 'Menampilkan nomor PR, nama pemohon, departemen, total pajak, dan status sisa anggaran dalam satu layar.',
                            en: 'Shows PR number, requester, branch, tax total, and budget impact at a glance.',
                        },
                    },
                    {
                        id: 'ml-btn',
                        number: 2,
                        label: {
                            id: 'Aksi Ramah Jempol (48 px)',
                            en: 'Thumb-Friendly Controls (48 px)',
                        },
                        description: {
                            id: 'Dirancang khusus untuk layar ponsel 375 px tanpa perlu mengetik ulang kata sandi.',
                            en: 'Designed for 375 px mobile screens with zero password friction.',
                        },
                    },
                    {
                        id: 'ml-sec',
                        number: 3,
                        label: {
                            id: 'Keamanan Token Sekali Pakai',
                            en: 'Single-Use Token Security',
                        },
                        description: {
                            id: 'Tautan otomatis kedaluwarsa dalam 72 jam atau seketika setelah diklik agar keputusan tidak bisa digandakan.',
                            en: 'Links expire after 72 hours or immediately upon use so decisions can never be replayed.',
                        },
                    },
                ],
                callout: {
                    tone: 'success',
                    title: {
                        id: 'Tetap Tersinkronisasi dengan Aplikasi Web',
                        en: 'Always Synced with the Web App',
                    },
                    body: {
                        id: 'Jika Anda sudah memutuskan lewat tautan HP, antrean di aplikasi web otomatis berkurang dan sebaliknya.',
                        en: 'Deciding via the mobile link clears the item from your web inbox immediately, and vice versa.',
                    },
                },
                actionHref: '/approvals',
                actionLabel: {
                    id: 'Lihat Antrean Aktif',
                    en: 'View Active Inbox',
                },
            },
            {
                id: 'apv-monitor',
                stepLabel: { id: 'Langkah 3', en: 'Step 3' },
                roleBadge: {
                    id: 'Penyetuju (Manajer)',
                    en: 'Approver (Manager)',
                },
                title: {
                    id: 'Pantau Kesehatan Anggaran Cabang di Dasbor',
                    en: 'Monitor Branch Budget Health on the Dashboard',
                },
                summary: {
                    id: 'Manajer dapat membawahi satu atau beberapa cabang sekaligus. Gunakan Dasbor Pengadaan untuk memantau perbandingan Terpakai, Terikat, dan Sisa Tersedia sebelum menyetujui belanja besar.',
                    en: 'Managers can oversee one or multiple branches. Use the Procurement Dashboard to inspect Spent, Committed, and Available balances before approving large requests.',
                },
                mockupKey: 'approver_dashboard',
                hotspots: [
                    {
                        id: 'ad-strip',
                        number: 1,
                        label: {
                            id: 'Kartu Kesehatan Anggaran',
                            en: 'Budget Health Hero Strip',
                        },
                        description: {
                            id: 'Menampilkan total alokasi aktif seluruh cabang yang Anda awasi beserta persentase pemakaian.',
                            en: 'Displays total active budget across your supervised branches and current utilization rate.',
                        },
                    },
                    {
                        id: 'ad-dept',
                        number: 2,
                        label: {
                            id: 'Utilisasi per Departemen',
                            en: 'Per-Department Utilization',
                        },
                        description: {
                            id: 'Bilah warna memudahkan Anda melihat cabang mana yang sudah mendekati 80% alokasi bulan berjalan.',
                            en: 'Color-coded bars immediately highlight branches nearing 80% of their period allocation.',
                        },
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Penyetuju Juga Bisa Mengajukan PR & Mencatat GRN',
                        en: 'Approvers Can Also Submit PRs & Record GRNs',
                    },
                    body: {
                        id: 'Jika Anda mengajukan PR sendiri, aturan anti self-approval otomatis meneruskannya ke atasan atau Finance sesuai matriks perusahaan.',
                        en: 'If you submit a PR yourself, anti self-approval automatically routes it to the next authority or Finance.',
                    },
                },
                actionHref: '/dashboard',
                actionLabel: {
                    id: 'Buka Dasbor Pengadaan',
                    en: 'Open Dashboard',
                },
                tourHref: '/dashboard?tour=1',
            },
        ],
    },
    {
        id: 'finance',
        label: { id: 'Keuangan (Finance)', en: 'Finance Team' },
        shortLabel: { id: 'Keuangan', en: 'Finance' },
        subtitle: {
            id: 'Penerbitan PO resmi, mesin 3-Way/2-Way Match, override ber-audit, pembayaran, dan export tutup buku.',
            en: 'PO issuance, 3-Way/2-Way Match engine, audited overrides, payment controls, and accounting exports.',
        },
        targetRoles: ['finance'],
        slides: [
            {
                id: 'fin-flow',
                stepLabel: { id: 'Peta Peran', en: 'Role Workflow' },
                roleBadge: { id: 'Keuangan (Finance)', en: 'Finance Team' },
                title: {
                    id: 'Kendali Penuh dari Penerbitan PO hingga Tutup Buku',
                    en: 'Full Control from PO Issuance to Month-End Close',
                },
                summary: {
                    id: 'Tim Keuangan memegang kendali atas penerbitan PO ke vendor, verifikasi faktur otomatis via 3-Way/2-Way Match, pencatatan bukti bayar, serta export 1-klik ke software akuntansi.',
                    en: 'Finance owns official PO issuance, automated 3-Way/2-Way invoice matching, transfer proof tracking, and 1-click export to your accounting ledger.',
                },
                mockupKey: 'flow',
                flowSteps: [
                    {
                        stepNumber: '01',
                        label: { id: 'Terbitkan PO', en: 'Issue PO' },
                        caption: {
                            id: 'PDF berlogo + link vendor',
                            en: 'Branded PDF + vendor link',
                        },
                        icon: 'receipt',
                        targetSlideIndex: 1,
                    },
                    {
                        stepNumber: '02',
                        label: { id: '3-Way Match', en: '3-Way Match' },
                        caption: {
                            id: 'Deteksi selisih qty/harga',
                            en: 'Detect qty/price variance',
                        },
                        icon: 'scale',
                        targetSlideIndex: 2,
                    },
                    {
                        stepNumber: '03',
                        label: { id: 'Bayar & Lunas', en: 'Pay & Settle' },
                        caption: {
                            id: 'Bukti transfer & tutup PO',
                            en: 'Transfer proof & close PO',
                        },
                        icon: 'shield-check',
                        targetSlideIndex: 2,
                    },
                    {
                        stepNumber: '04',
                        label: {
                            id: 'Export Akuntansi',
                            en: 'Accounting Export',
                        },
                        caption: {
                            id: 'Accurate, Jurnal, Xero, QB',
                            en: 'Accurate, Jurnal, Xero, QB',
                        },
                        icon: 'file-spreadsheet',
                        targetSlideIndex: 3,
                    },
                ],
                callout: {
                    tone: 'info',
                    title: {
                        id: 'Finance Juga Dapat Mengelola Master Data',
                        en: 'Finance Can Also Maintain Master Data',
                    },
                    body: {
                        id: 'Anda memiliki akses penuh ke menu Daftar Vendor (rekening bank), Katalog Item, dan Anggaran (Budget) untuk menjaga akurasi data pembayaran.',
                        en: 'You also have access to Vendors (bank details), Item Catalog, and Budgets to keep payment records accurate.',
                    },
                },
                actionHref: '/purchase-orders',
                actionLabel: {
                    id: 'Buka Pesanan Pembelian',
                    en: 'Open Purchase Orders',
                },
            },
            {
                id: 'fin-po',
                stepLabel: { id: 'Langkah 1', en: 'Step 1' },
                roleBadge: { id: 'Keuangan (Finance)', en: 'Finance Team' },
                title: {
                    id: 'Terbitkan PO, Unduh PDF & Kirim Tautan Vendor',
                    en: 'Issue POs, Download PDFs & Send Vendor Links',
                },
                summary: {
                    id: 'PR yang sudah disetujui namun belum memiliki vendor muncul di antrean penerbitan PO. Pilih vendor, terbitkan PO, unduh PDF resmi, lalu kirim tautan Portal Vendor agar supplier bisa langsung unggah faktur.',
                    en: 'Approved PRs without a pre-assigned vendor queue for PO issuance. Select a supplier, issue the PO, download the branded PDF, and dispatch the Vendor Portal link.',
                },
                mockupKey: 'finance_po_queue',
                hotspots: [
                    {
                        id: 'fp-issue',
                        number: 1,
                        label: {
                            id: 'Terbitkan PO dari PR Disetujui',
                            en: 'Issue PO from Approved PR',
                        },
                        description: {
                            id: 'Menetapkan vendor resmi dan menerbitkan nomor urut PO-YYYY-XXXX tanpa mengetik ulang baris item.',
                            en: 'Assigns the official supplier and generates sequential PO-YYYY-XXXX numbering with zero re-typing.',
                        },
                    },
                    {
                        id: 'fp-send',
                        number: 2,
                        label: {
                            id: 'Kirim PO & Salin Tautan Vendor',
                            en: 'Send PO & Copy Vendor Link',
                        },
                        description: {
                            id: 'Mengirim email berlampiran PDF PO sekaligus menyediakan tautan Portal Vendor untuk dibagikan via WhatsApp.',
                            en: 'Emails the PDF PO attachment and provides a shareable Vendor Portal link for WhatsApp or chat.',
                        },
                    },
                    {
                        id: 'fp-manual',
                        number: 3,
                        label: {
                            id: 'Catat Invoice Manual (Opsional)',
                            en: 'Manual Invoice Entry (Fallback)',
                        },
                        description: {
                            id: 'Jika vendor mengirim faktur kertas atau lewat WhatsApp, Finance tetap bisa mencatatnya langsung dari halaman detail PO.',
                            en: 'If a supplier sends a paper or WhatsApp bill, Finance can record it manually from the PO detail page.',
                        },
                    },
                ],
                callout: {
                    tone: 'success',
                    title: {
                        id: 'Rekening Vendor Muncul Otomatis di Kontrol Bayar',
                        en: 'Vendor Bank Info Auto-Surfaces at Payment',
                    },
                    body: {
                        id: 'Lengkapi nama bank, nomor rekening, dan pemilik rekening di Daftar Vendor agar Finance tidak salah transfer saat pembayaran.',
                        en: 'Keep vendor bank name, account number, and holder filled in under Vendors to prevent transfer mistakes.',
                    },
                },
                actionHref: '/purchase-orders',
                actionLabel: {
                    id: 'Buka Pesanan Pembelian',
                    en: 'Open Purchase Orders',
                },
            },
            {
                id: 'fin-match',
                stepLabel: { id: 'Langkah 2', en: 'Step 2' },
                roleBadge: { id: 'Keuangan (Finance)', en: 'Finance Team' },
                title: {
                    id: 'Tangani Selisih 3-Way Match, Override & Tandai Lunas',
                    en: 'Resolve 3-Way Variances, Override & Mark as Paid',
                },
                summary: {
                    id: 'Di menu Invoice & 3-Way Match, periksa tagihan berstatus Selisih Terdeteksi. Setelah barang diterima (Hitung Ulang Match) atau disetujui Override Selisih, jadwal dan pelunasan otomatis terbuka beserta unggah bukti transfer.',
                    en: 'Under Invoices & 3-Way Match, inspect any Variance Detected bills. Once missing GRNs arrive (Re-Match) or Finance approves an audited Override, payment scheduling and settlement unlock.',
                },
                mockupKey: 'finance_match_override',
                hotspots: [
                    {
                        id: 'fm-rematch',
                        number: 1,
                        label: { id: 'Hitung Ulang Match', en: 'Re-Match Now' },
                        description: {
                            id: 'Tekan tombol ini setelah staf gudang melengkapi GRN susulan agar status langsung berubah ke Cocok (Matched).',
                            en: 'Click after warehouse staff log remaining GRNs to re-evaluate and flip status to Matched.',
                        },
                    },
                    {
                        id: 'fm-override',
                        number: 2,
                        label: {
                            id: 'Override Selisih (Alasan Wajib)',
                            en: 'Override Variance (Mandatory Reason)',
                        },
                        description: {
                            id: 'Membuka kunci bayar untuk kenaikan harga yang sudah disetujui manajemen; alasan terekam permanen di Log Audit.',
                            en: 'Unlocks payment for approved price adjustments; the reason is permanently stamped into Audit Logs.',
                        },
                    },
                    {
                        id: 'fm-paid',
                        number: 3,
                        label: {
                            id: 'Tandai Lunas + Bukti Transfer',
                            en: 'Mark as Paid + Transfer Proof',
                        },
                        description: {
                            id: 'Melampirkan bukti transfer (PDF/Foto) sekaligus memindahkan dana anggaran dari Committed ke Spent dan menutup PO jika selesai.',
                            en: 'Attaches transfer proof (PDF/Photo), moves budget from Committed to Spent, and auto-closes settled POs.',
                        },
                    },
                ],
                callout: {
                    tone: 'warning',
                    title: {
                        id: 'Pembayaran Terkunci Demi Mencegah Bayar Ganda / Lebih',
                        en: 'Payment Lock Prevents Overbilling',
                    },
                    body: {
                        id: 'Sistem sengaja mengunci pembayaran pada invoice yang belum Cocok agar tidak ada pembayaran sebelum barang benar-benar diterima.',
                        en: 'Payments stay locked on unmatched bills so company funds never leave before goods or services are verified.',
                    },
                },
                actionHref: '/invoices',
                actionLabel: {
                    id: 'Buka Invoice & 3-Way Match',
                    en: 'Open Invoices & Match',
                },
            },
            {
                id: 'fin-export',
                stepLabel: { id: 'Langkah 3', en: 'Step 3' },
                roleBadge: { id: 'Keuangan (Finance)', en: 'Finance Team' },
                title: {
                    id: 'Export Akuntansi 1-Klik untuk Tutup Buku Bulanan',
                    en: '1-Click Accounting Export for Month-End Close',
                },
                summary: {
                    id: 'Buka menu Export Akuntansi, pilih preset software pembukuan Anda (Accurate Online, Mekari Jurnal, Xero, atau QuickBooks), filter periode tanggal, tinjau ringkasan pratinjau, lalu unduh CSV UTF-8 atau Excel (.xls).',
                    en: 'Open Accounting Export, pick your ledger preset (Accurate Online, Mekari Jurnal, Xero, or QuickBooks), filter dates, verify the live preview summary, and download UTF-8 CSV or Excel (.xls).',
                },
                mockupKey: 'finance_export',
                hotspots: [
                    {
                        id: 'fe-preset',
                        number: 1,
                        label: {
                            id: '4 Preset Kolom Siap Import',
                            en: '4 Import-Ready Presets',
                        },
                        description: {
                            id: 'Header kolom otomatis mengikuti template resmi Accurate, Mekari Jurnal, Xero, atau QuickBooks tanpa ubah manual di Excel.',
                            en: 'Column headers automatically match Accurate, Mekari Jurnal, Xero, or QuickBooks templates with zero manual reformatting.',
                        },
                    },
                    {
                        id: 'fe-scope',
                        number: 2,
                        label: {
                            id: 'Filter Hanya Cocok & Override',
                            en: 'Matched & Overridden Scope',
                        },
                        description: {
                            id: 'Secara default hanya mengekspor tagihan valid agar faktur bermasalah tidak ikut masuk buku besar.',
                            en: 'Defaults to verified bills only so disputed invoices never pollute your general ledger.',
                        },
                    },
                    {
                        id: 'fe-download',
                        number: 3,
                        label: {
                            id: 'CSV UTF-8 BOM & Excel (.xls)',
                            en: 'UTF-8 BOM CSV & Excel (.xls)',
                        },
                        description: {
                            id: 'Bebas karakter rusak di Microsoft Excel dan dilengkapi sanitasi anti-CSV Formula Injection.',
                            en: 'Opens cleanly in Microsoft Excel with built-in protection against CSV formula injection.',
                        },
                    },
                ],
                callout: {
                    tone: 'success',
                    title: {
                        id: 'Selalu Terbuka Bahkan Saat Mode Baca Saja',
                        en: 'Always Accessible Even in Read-Only Mode',
                    },
                    body: {
                        id: 'Data keuangan Anda adalah milik perusahaan Anda sepenuhnya: fitur Export Akuntansi tetap terbuka 100% kapan saja.',
                        en: 'Your financial data always belongs to your business: Accounting Export stays 100% open at all times.',
                    },
                },
                actionHref: '/reports/export',
                actionLabel: {
                    id: 'Buka Export Akuntansi',
                    en: 'Open Accounting Export',
                },
                tourHref: '/reports/export?tour=1',
                requiredPermission: 'can_manage_finance',
            },
        ],
    },
];
