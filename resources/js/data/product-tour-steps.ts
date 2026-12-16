import type { LocalizedText } from '@/data/user-guide-content';

export type TourKey =
    | 'dashboard'
    | 'pr_form'
    | 'invoice_show'
    | 'accounting_export';

export type ProductTourStepConfig = {
    selector: string;
    title: LocalizedText;
    description: LocalizedText;
    side?: 'top' | 'right' | 'bottom' | 'left';
    align?: 'start' | 'center' | 'end';
};

export function resolveTourKeyForPath(pathname: string): TourKey | null {
    const cleanPath = pathname.split('?')[0].replace(/\/+$/, '') || '/';

    if (cleanPath === '/dashboard') {
        return 'dashboard';
    }

    if (
        cleanPath === '/purchase-requests/create' ||
        /^\/purchase-requests\/[^/]+\/edit$/.test(cleanPath)
    ) {
        return 'pr_form';
    }

    if (/^\/invoices\/[^/]+$/.test(cleanPath)) {
        return 'invoice_show';
    }

    if (cleanPath === '/reports/export') {
        return 'accounting_export';
    }

    return null;
}

export const PRODUCT_TOUR_STEPS: Record<TourKey, ProductTourStepConfig[]> = {
    dashboard: [
        {
            selector: '[data-tour="demo-role-switcher"]',
            title: {
                id: 'Ganti Peran Demo Seketika',
                en: 'Switch Demo Roles Instantly',
            },
            description: {
                id: 'Coba berpindah antara Pemilik, Finance, Approver, dan Pemohon untuk melihat perbedaan menu serta hak akses secara langsung.',
                en: 'Switch between Owner, Finance, Approver, and Requester to experience how navigation and permissions adapt per role.',
            },
            side: 'bottom',
            align: 'end',
        },
        {
            selector: '[data-tour="dashboard-budget-health"]',
            title: {
                id: 'Kesehatan Anggaran Real-Time',
                en: 'Real-Time Budget Health',
            },
            description: {
                id: 'Bilah ini memisahkan dana Terpakai (hijau), Terikat dari PR/PO berjalan (amber), dan Sisa Tersedia. Klik kartu untuk membuka rincian anggaran per cabang.',
                en: 'This bar separates Spent funds (pine), Committed funds from active PRs/POs (amber), and Available balance. Click to open full branch budgets.',
            },
            side: 'bottom',
            align: 'start',
        },
        {
            selector: '[data-tour="dashboard-priority-cards"]',
            title: {
                id: 'Tiga Kartu Prioritas Aksi',
                en: 'Three Actionable Priority Cards',
            },
            description: {
                id: 'Sorotan langsung untuk PR yang menunggu persetujuan Anda, PO aktif, serta faktur dengan selisih 3-Way Match yang sedang dikunci pembayarannya.',
                en: 'Highlights requests awaiting your approval, open POs, and any invoices locked by 3-Way Match variances.',
            },
            side: 'bottom',
            align: 'center',
        },
        {
            selector: '[data-tour="dashboard-create-pr"]',
            title: {
                id: 'Mulai Pengajuan Belanja (PR)',
                en: 'Start a Purchase Request (PR)',
            },
            description: {
                id: 'Klik tombol ini untuk mengajukan pembelian Barang Fisik atau Jasa dengan pengecekan sisa anggaran otomatis.',
                en: 'Click here to request physical goods or services with live branch budget checks.',
            },
            side: 'left',
            align: 'center',
        },
        {
            selector: '[data-tour="sidebar-nav-groups"]',
            title: {
                id: 'Navigasi Terkelompok 4 Seksi',
                en: 'Four-Section Grouped Navigation',
            },
            description: {
                id: 'Seluruh modul dikelompokkan mengikuti alur kerja: Belanja, Keuangan, Master Data, dan Organisasi. Angka kecil menandakan antrean persetujuan aktif Anda.',
                en: 'Modules follow your workflow order: Spend, Finance, Master Data, and Organization. Badges highlight your active approval queue.',
            },
            side: 'right',
            align: 'start',
        },
    ],
    pr_form: [
        {
            selector: '[data-tour="pr-buy-type"]',
            title: {
                id: 'Pilih Barang Fisik atau Jasa',
                en: 'Choose Physical Goods or Services',
            },
            description: {
                id: 'Barang Fisik melalui Penerimaan Barang (GRN) + 3-Way Match. Jasa cukup Konfirmasi Selesai Jasa + 2-Way Match.',
                en: 'Physical Goods follow Goods Receipt (GRN) + 3-Way Match. Services use Service Completion Confirmation + 2-Way Match.',
            },
            side: 'bottom',
            align: 'start',
        },
        {
            selector: '[data-tour="pr-items-section"]',
            title: {
                id: 'Katalog Opsional atau Ketik Bebas',
                en: 'Optional Catalog or Free Text',
            },
            description: {
                id: 'Pilih item dari katalog untuk mengisi harga standar otomatis, atau ketik langsung item non-katalog beserta qty dan satuan.',
                en: 'Pick a catalog item to autofill unit and reference price, or add custom free-text lines anytime.',
            },
            side: 'top',
            align: 'start',
        },
        {
            selector: '[data-tour="pr-budget-guardrail"]',
            title: {
                id: 'Guardrail Sisa Anggaran Live',
                en: 'Live Budget Guardrail Preview',
            },
            description: {
                id: 'Bilah ini menghitung dampak total PR terhadap sisa anggaran departemen secara langsung sebelum pengajuan dikirim.',
                en: 'This meter calculates how your PR total impacts branch headroom in real time before submission.',
            },
            side: 'left',
            align: 'start',
        },
        {
            selector: '[data-tour="pr-submit-actions"]',
            title: {
                id: 'Simpan Draft vs Ajukan PR',
                en: 'Save Draft vs Submit PR',
            },
            description: {
                id: 'Ajukan PR langsung menahan dana (Committed) dan mengirim notifikasi ke penyetuju. Simpan Draft hanya menyimpan tanpa menahan anggaran.',
                en: 'Submitting reserves Committed funds and notifies approvers. Saving a Draft keeps your work private without holding funds.',
            },
            side: 'top',
            align: 'center',
        },
    ],
    invoice_show: [
        {
            selector: '[data-tour="invoice-match-status"]',
            title: {
                id: 'Status 3-Way / 2-Way Match',
                en: '3-Way / 2-Way Match Status',
            },
            description: {
                id: 'Menampilkan hasil pencocokan otomatis antara PO, GRN (atau konfirmasi jasa), dan faktur vendor beserta status pembayaran.',
                en: 'Shows the automated comparison outcome across PO, GRN (or service confirmation), and vendor invoice alongside payment status.',
            },
            side: 'bottom',
            align: 'start',
        },
        {
            selector: '[data-tour="invoice-match-table"]',
            title: {
                id: 'Rincian Perbandingan per Item',
                en: 'Line-by-Line Match Breakdown',
            },
            description: {
                id: 'Bandingkan Qty Dipesan, Qty Diterima di GRN, Qty Ditagih, serta selisih harga terhadap toleransi perusahaan pada setiap baris.',
                en: 'Compare Ordered Qty, Received GRN Qty, Billed Qty, and price variance against company tolerance per line item.',
            },
            side: 'top',
            align: 'start',
        },
        {
            selector: '[data-tour="invoice-override-actions"]',
            title: {
                id: 'Hitung Ulang Match atau Override',
                en: 'Re-Match or Audited Override',
            },
            description: {
                id: 'Jika barang susulan baru dicatat di GRN, klik Hitung Ulang Match. Untuk selisih harga yang disetujui manajemen, Finance dapat melakukan Override dengan alasan wajib di Log Audit.',
                en: 'Run Re-Match after remaining GRNs are recorded, or use Finance Override with a mandatory audit-logged reason for approved adjustments.',
            },
            side: 'bottom',
            align: 'end',
        },
        {
            selector: '[data-tour="invoice-payment-panel"]',
            title: {
                id: 'Kontrol Pembayaran Terkunci',
                en: 'Locked Payment Controls',
            },
            description: {
                id: 'Pembayaran otomatis terbuka hanya ketika tagihan Cocok atau Override Disetujui. Unggah bukti transfer saat menandai Lunas untuk menutup PO otomatis.',
                en: 'Payment unlocks only once Matched or Override Approved. Attach transfer proof when marking Paid to auto-close settled POs.',
            },
            side: 'left',
            align: 'start',
        },
    ],
    accounting_export: [
        {
            selector: '[data-tour="export-presets"]',
            title: {
                id: 'Pilih Preset Software Akuntansi',
                en: 'Pick Your Accounting Software Preset',
            },
            description: {
                id: 'Kolom ekspor langsung disesuaikan dengan template Accurate Online, Mekari Jurnal, Xero, atau QuickBooks Online.',
                en: 'Columns automatically map to Accurate Online, Mekari Jurnal, Xero, or QuickBooks Online import templates.',
            },
            side: 'bottom',
            align: 'start',
        },
        {
            selector: '[data-tour="export-format"]',
            title: {
                id: 'Format CSV UTF-8 atau Excel (.xls)',
                en: 'UTF-8 CSV or Excel (.xls) Format',
            },
            description: {
                id: 'Keduanya siap dibuka langsung di Microsoft Excel dan dilengkapi sanitasi keamanan anti-CSV Formula Injection.',
                en: 'Both open cleanly in Microsoft Excel with built-in protection against CSV formula injection.',
            },
            side: 'top',
            align: 'start',
        },
        {
            selector: '[data-tour="export-download-btn"]',
            title: {
                id: 'Perbarui Pratinjau & Unduh 1-Klik',
                en: 'Refresh Preview & Download in 1 Click',
            },
            description: {
                id: 'Sesuaikan filter tanggal dan cakupan tagihan, cek jumlah invoice di pratinjau, lalu klik Unduh File Export.',
                en: 'Adjust dates and invoice scope, confirm totals in the preview, then click Download Export File.',
            },
            side: 'top',
            align: 'end',
        },
        {
            selector: '[data-tour="export-preview"]',
            title: {
                id: 'Pratinjau Baris Sebelum Tutup Buku',
                en: 'Live Row Preview Before Close',
            },
            description: {
                id: 'Memastikan jumlah tagihan, total baris item, dan nominal sudah akurat sebelum diimpor ke buku besar.',
                en: 'Verify invoice counts, line rows, and totals before importing into your accounting ledger.',
            },
            side: 'top',
            align: 'start',
        },
    ],
};
