import {
    AlertTriangle,
    Building2,
    Check,
    CheckCircle2,
    Copy,
    CreditCard,
    Download,
    FileSpreadsheet,
    Lock,
    Mail,
    PackageCheck,
    ReceiptText,
    RefreshCw,
    ShieldCheck,
    Smartphone,
    Upload,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import type { GuideHotspot, GuideMockupKey } from '@/data/user-guide-content';
import { pickText } from '@/data/user-guide-content';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type GuideUiMockupProps = {
    mockupKey: GuideMockupKey;
    hotspots?: GuideHotspot[];
};

function HotspotPin({
    number,
    active,
    label,
    onSelect,
}: {
    number: number;
    active: boolean;
    label: string;
    onSelect: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            aria-label={`${number}. ${label}`}
            onClick={onSelect}
            className={cn(
                'inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full font-mono text-[11px] font-bold transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95',
                active
                    ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                    : 'border border-primary/45 bg-card text-primary hover:bg-primary/10',
            )}
        >
            {number}
        </button>
    );
}

export function GuideUiMockup({
    mockupKey,
    hotspots = [],
}: GuideUiMockupProps) {
    const { locale, t } = useTranslation();
    const [activeHotspotId, setActiveHotspotId] = useState<string>(
        hotspots[0]?.id ?? '',
    );

    const selectedHotspot =
        hotspots.find((h) => h.id === activeHotspotId) ?? hotspots[0] ?? null;

    const pin = (index: number) => {
        const hs = hotspots[index];
        if (!hs) {
            return null;
        }
        return (
            <HotspotPin
                number={hs.number}
                active={selectedHotspot?.id === hs.id}
                label={pickText(hs.label, locale)}
                onSelect={() => setActiveHotspotId(hs.id)}
            />
        );
    };

    const isHighlighted = (index: number): boolean => {
        const hs = hotspots[index];
        return Boolean(hs && selectedHotspot?.id === hs.id);
    };

    const highlightClass = (index: number): string =>
        cn(
            'rounded-lg border p-3 transition-[border-color,background-color,box-shadow] duration-150',
            isHighlighted(index)
                ? 'border-primary/60 bg-primary/[0.045] ring-1 ring-primary/20'
                : 'border-border bg-card',
        );

    const renderScreen = () => {
        switch (mockupKey) {
            case 'budget_guardrail':
                return (
                    <div className="space-y-3">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="flex items-center gap-2 font-semibold">
                                    <Wallet
                                        className="size-3.5 text-primary"
                                        aria-hidden="true"
                                    />
                                    CKT · Central Kitchen (Q4)
                                </span>
                                <div className="flex items-center gap-2">
                                    <span className="font-mono font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                                        74%
                                    </span>
                                    {pin(0)}
                                </div>
                            </div>
                            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                                <div className="h-full w-[32%] bg-primary" />
                                <div className="h-full w-[42%] bg-amber-500" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-muted-foreground">
                                        {t('budgets.available')}
                                    </span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-base font-semibold text-primary tabular-nums">
                                    Rp 22.100.000
                                </p>
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                    {t('budgets.allocated')}: Rp 85.000.000
                                </p>
                            </div>

                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-medium text-foreground">
                                        {t('onboarding.budget_mode')}
                                    </span>
                                    {pin(2)}
                                </div>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                                        Warn
                                    </span>
                                    <span className="rounded-md bg-destructive/12 px-2 py-0.5 text-[11px] font-medium text-destructive">
                                        Hard Block
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'approval_magic_link':
            case 'approval_inbox':
                return (
                    <div className="space-y-3">
                        <div className={highlightClass(0)}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="font-mono text-[11px] text-muted-foreground">
                                        PR-2026-0014 · CKT
                                    </p>
                                    <p className="text-sm font-semibold">
                                        Arabica Espresso Beans (100 kg)
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <StatusBadge value="pending_approval" />
                                    {pin(0)}
                                </div>
                            </div>
                            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
                                    <Check className="size-3" /> 1. Manajer
                                </span>
                                <span className="text-muted-foreground">→</span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-800 dark:text-amber-300">
                                    2. Finance (Aktif)
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                                    <span className="flex items-center gap-1.5">
                                        <Smartphone
                                            className="size-3.5 text-primary"
                                            aria-hidden="true"
                                        />
                                        /approve/token-hmac
                                    </span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1.5 text-[11px] text-muted-foreground">
                                    72h single-use · Email / WA / Slack
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                                    <span className="flex items-center gap-1.5">
                                        <ShieldCheck
                                            className="size-3.5 text-primary"
                                            aria-hidden="true"
                                        />
                                        Anti Self-Approval
                                    </span>
                                    {pin(2)}
                                </div>
                                <div className="mt-2 flex gap-1.5">
                                    <span className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground">
                                        {t('approvals.approve', 'Setujui')}
                                    </span>
                                    <span className="rounded-md border border-destructive/40 px-2.5 py-1 text-[11px] font-medium text-destructive">
                                        {t('approvals.reject', 'Tolak')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'po_vendor_portal':
            case 'finance_po_queue':
                return (
                    <div className="space-y-3">
                        <div className={highlightClass(0)}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <ReceiptText
                                        className="size-4 text-primary"
                                        aria-hidden="true"
                                    />
                                    <div>
                                        <p className="font-mono text-xs font-semibold">
                                            PO-2026-0008
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">
                                            CV Roastery Nusantara · Rp
                                            19.980.000
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-2 py-1 text-[11px] font-medium">
                                        <Download className="size-3" /> PDF + QR
                                    </span>
                                    {pin(0)}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                                    <span className="flex items-center gap-1.5">
                                        <Copy className="size-3.5 text-primary" />
                                        /v/po/secure-token
                                    </span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    ETA: 2026-12-20 · Login-Free Portal
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                                    <span className="flex items-center gap-1.5">
                                        <Upload className="size-3.5 text-primary" />
                                        Invoice PDF / Photo
                                    </span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Auto WebP · Max 25 MB / 5 files
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'match_and_export':
            case 'finance_match_override':
                return (
                    <div className="space-y-3">
                        <div className={highlightClass(0)}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-xs font-semibold">
                                    INV-041 · 3-Way Match
                                </span>
                                <div className="flex items-center gap-2">
                                    <StatusBadge value="variance_detected" />
                                    {pin(0)}
                                </div>
                            </div>
                            <div className="mt-2.5 grid grid-cols-3 divide-x divide-border rounded-md bg-muted/50 py-2 text-center text-xs tabular-nums">
                                <div>
                                    <p className="text-[10px] text-muted-foreground">
                                        PO
                                    </p>
                                    <p className="font-semibold">100 kg</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-muted-foreground">
                                        GRN
                                    </p>
                                    <p className="font-semibold text-amber-700 dark:text-amber-400">
                                        80 kg
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-muted-foreground">
                                        Invoice
                                    </p>
                                    <p className="font-semibold text-destructive">
                                        100 kg
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                                    <span className="flex items-center gap-1.5">
                                        <RefreshCw className="size-3.5 text-amber-600" />
                                        Override / Re-Match
                                    </span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Reason logged permanently in Audit Trail
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-medium">
                                    <span className="flex items-center gap-1.5">
                                        <Lock className="size-3.5 text-destructive" />
                                        Payment & Export
                                    </span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Accurate · Jurnal · Xero · QuickBooks
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'org_settings':
                return (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-semibold">
                                    PO Logo
                                </span>
                                {pin(0)}
                            </div>
                            <div className="mt-2 flex items-center gap-2 rounded-md bg-muted/60 p-2 text-[11px]">
                                <ShieldCheck className="size-4 text-primary" />
                                <span>WebP + PNG</span>
                            </div>
                        </div>
                        <div className={highlightClass(1)}>
                            <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-semibold">
                                    Budget Mode
                                </span>
                                {pin(1)}
                            </div>
                            <p className="mt-2 font-mono text-xs text-primary">
                                warn / block
                            </p>
                        </div>
                        <div className={highlightClass(2)}>
                            <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-semibold">
                                    Tolerance
                                </span>
                                {pin(2)}
                            </div>
                            <p className="mt-2 font-mono text-base font-semibold tabular-nums">
                                ± 2.0%
                            </p>
                        </div>
                    </div>
                );

            case 'departments_rules':
                return (
                    <div className="space-y-2.5">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="flex items-center gap-1.5 font-semibold">
                                    <Building2 className="size-3.5 text-primary" />
                                    CKT · Central Kitchen
                                </span>
                                {pin(0)}
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                Primary: Manajer Ops · Backup: Head of Ops
                            </p>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Tier ≥ Rp 5.000.000</span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Step 1: Manager → Step 2: Finance
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Global / Branch Scope</span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Tier ≥ Rp 25 Jt → Owner
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'team_audit':
                return (
                    <div className="space-y-2.5">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span className="flex items-center gap-1.5">
                                    <Mail className="size-3.5 text-primary" />
                                    Invite Member
                                </span>
                                {pin(0)}
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                                finance@company.id · Role: Finance
                            </p>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Immutable Log</span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 font-mono text-[11px] text-primary">
                                    invoice.overridden
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Old vs New Diff</span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                                    variance → override_approved
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'billing_quota':
                return (
                    <div className="space-y-2.5">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="flex items-center gap-1.5 font-semibold">
                                    <CreditCard className="size-3.5 text-primary" />
                                    Growth Plan · PO Quota
                                </span>
                                <div className="flex items-center gap-2">
                                    <span className="font-mono font-semibold tabular-nums">
                                        18 / 250
                                    </span>
                                    {pin(0)}
                                </div>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div className="h-full w-[12%] rounded-full bg-primary" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>IDR / USD Checkout</span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Midtrans QRIS · Lemon Squeezy
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Read-Only Safeguard</span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Export stays open after trial
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'pr_hybrid_form':
                return (
                    <div className="space-y-2.5">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span>
                                    {t('pr.purchase_type', 'Purchase Type')}
                                </span>
                                {pin(0)}
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                                <div className="rounded-md border border-primary bg-primary/10 px-2.5 py-1.5 font-medium text-primary">
                                    ● Barang Fisik (GRN)
                                </div>
                                <div className="rounded-md border border-border px-2.5 py-1.5 text-muted-foreground">
                                    ○ Jasa (2-Way)
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Catalog / Free Text</span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    100 kg × Rp 180.000 = Rp 18.000.000
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Budget Headroom</span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 text-[11px] font-medium text-primary tabular-nums">
                                    Sisa: Rp 38.695.000 (Aman)
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'pr_tracking':
                return (
                    <div className="space-y-2.5">
                        <div className={highlightClass(0)}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-xs font-semibold">
                                    PR-2026-0011 · Packaging Cups
                                </span>
                                <div className="flex items-center gap-2">
                                    <StatusBadge value="approved" />
                                    {pin(0)}
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Duplicate PR</span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Copy monthly routine items in 1 click
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Linked PO</span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 font-mono text-[11px] text-primary">
                                    → PO-2026-0004 (Sent)
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'grn_upload':
                return (
                    <div className="space-y-2.5">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="flex items-center gap-1.5 font-semibold">
                                    <PackageCheck className="size-3.5 text-primary" />
                                    GRN-2026-0002 · Partial Delivery
                                </span>
                                {pin(0)}
                            </div>
                            <p className="mt-1 font-mono text-xs tabular-nums">
                                Ordered: 100 kg · Received Now: 80 kg (Rem: 20
                                kg)
                            </p>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Surat Jalan Photo</span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Compressed to WebP automatically
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Service Confirm</span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    1-click BAST confirmation for Services
                                </p>
                            </div>
                        </div>
                    </div>
                );

            case 'magic_link_mobile':
                return (
                    <div className="mx-auto max-w-xs space-y-2.5 rounded-xl border border-border bg-background p-3.5">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span>PR-2026-0014 · CKT</span>
                                {pin(0)}
                            </div>
                            <p className="mt-1 text-base font-semibold tabular-nums">
                                Rp 19.980.000
                            </p>
                        </div>
                        <div className={highlightClass(1)}>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span>Thumb Controls (48 px)</span>
                                {pin(1)}
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-1.5 text-center text-xs font-medium">
                                <span className="rounded-md bg-primary py-1.5 text-primary-foreground">
                                    Setujui
                                </span>
                                <span className="rounded-md border border-destructive/40 py-1.5 text-destructive">
                                    Tolak
                                </span>
                            </div>
                        </div>
                        <div className={highlightClass(2)}>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <CheckCircle2 className="size-3.5 text-primary" />
                                    HMAC Token · 72h
                                </span>
                                {pin(2)}
                            </div>
                        </div>
                    </div>
                );

            case 'approver_dashboard':
                return (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span>Active Budget Health</span>
                                {pin(0)}
                            </div>
                            <p className="mt-1.5 text-lg font-semibold tabular-nums">
                                Rp 185.000.000
                            </p>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div className="h-full w-[45%] rounded-full bg-amber-500" />
                            </div>
                        </div>
                        <div className={highlightClass(1)}>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span>Branch Breakdown</span>
                                {pin(1)}
                            </div>
                            <div className="mt-2 space-y-1 text-[11px] tabular-nums">
                                <div className="flex justify-between">
                                    <span>CKT · Kitchen</span>
                                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                                        82%
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>OUT · Outlet Kemang</span>
                                    <span className="font-semibold text-primary">
                                        34%
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'finance_export':
                return (
                    <div className="space-y-2.5">
                        <div className={highlightClass(0)}>
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span className="flex items-center gap-1.5">
                                    <FileSpreadsheet className="size-3.5 text-primary" />
                                    Accounting Presets
                                </span>
                                {pin(0)}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                                {[
                                    'Accurate Online',
                                    'Mekari Jurnal',
                                    'Xero',
                                    'QuickBooks',
                                ].map((name, i) => (
                                    <span
                                        key={name}
                                        className={cn(
                                            'rounded-md border px-2 py-0.5 font-medium',
                                            i === 0
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-border text-muted-foreground',
                                        )}
                                    >
                                        {name}
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className={highlightClass(1)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>Matched & Override</span>
                                    {pin(1)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Excludes disputed / variance bills
                                </p>
                            </div>
                            <div className={highlightClass(2)}>
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>UTF-8 CSV / .xls</span>
                                    {pin(2)}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Formula injection sanitized
                                </p>
                            </div>
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <div className="overflow-hidden rounded-xl border border-border bg-muted/35">
            {/* Mockup browser/app chrome header */}
            <div className="flex items-center justify-between border-b border-border bg-card/80 px-4 py-2">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="size-2 rounded-full bg-border" />
                    <span className="size-2 rounded-full bg-border" />
                    <span className="size-2 rounded-full bg-primary/60" />
                </div>
                <span className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
                    Pengadaan UI Simulation
                </span>
            </div>

            <div className="p-4">{renderScreen()}</div>

            {/* Interactive Hotspot Inspection Panel */}
            {hotspots.length > 0 && selectedHotspot && (
                <div className="border-t border-border bg-card px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5 pb-2.5">
                        {hotspots.map((hs) => {
                            const active = hs.id === selectedHotspot.id;
                            return (
                                <button
                                    key={hs.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setActiveHotspotId(hs.id)}
                                    className={cn(
                                        'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]',
                                        active
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-muted/40 text-muted-foreground hover:border-primary/40 hover:text-foreground',
                                    )}
                                >
                                    <span className="font-mono text-[11px] font-bold">
                                        {hs.number}
                                    </span>
                                    <span>{pickText(hs.label, locale)}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/12 font-mono text-[11px] font-bold text-primary">
                            {selectedHotspot.number}
                        </span>
                        <div>
                            <p className="font-semibold text-foreground">
                                {pickText(selectedHotspot.label, locale)}
                            </p>
                            <p className="mt-0.5 text-muted-foreground">
                                {pickText(selectedHotspot.description, locale)}
                            </p>
                        </div>
                    </div>

                    <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <AlertTriangle
                            className="size-3 text-primary/80"
                            aria-hidden="true"
                        />
                        {t('guide.hotspot_prompt')}
                    </p>
                </div>
            )}
        </div>
    );
}
