import { Head, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Check,
    CheckCircle2,
    Clock,
    ShieldAlert,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { LocaleToggle } from '@/components/pengadaan/locale-toggle';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type MagicApprovalProps = {
    state: 'valid' | 'used' | 'expired' | 'invalid';
    token: string;
    summary: {
        organization_name: string;
        approver_name: string;
        step_no: number;
        step_status: string;
        pr_no: string;
        title: string;
        reason: string | null;
        buy_type: 'goods' | 'service';
        need_dt: string | null;
        department: string | null;
        requester: string | null;
        vendor: string | null;
        currency: string;
        subtotal: number;
        tax_pct: number;
        tax_amt: number;
        total_amt: number;
        status: string;
        over_bgt: boolean;
        rej_note: string | null;
        budget: {
            has_budget: boolean;
            currency: string;
            allocated: number;
            available: number;
            remaining_after: number;
            is_over_budget: boolean;
        } | null;
        items: Array<{
            id: number;
            item_name: string;
            unit: string;
            qty: number;
            unit_price: number;
            line_total: number;
        }>;
    } | null;
};

export default function MagicApprovalPage({
    state,
    token,
    summary,
}: MagicApprovalProps) {
    const { t, formatCurrency } = useTranslation();
    const [showRejectBox, setShowRejectBox] = useState(false);

    const form = useForm({
        decision: 'approve' as 'approve' | 'reject',
        note: '',
    });

    const handleApprove = (): void => {
        form.transform((current) => ({
            ...current,
            decision: 'approve',
            note: '',
        }));
        form.post(`/approve/${token}`);
    };

    const handleRejectSubmit = (e: FormEvent): void => {
        e.preventDefault();
        form.transform((current) => ({
            ...current,
            decision: 'reject',
        }));
        form.post(`/approve/${token}`);
    };

    return (
        <>
            <Head
                title={
                    summary
                        ? `${t('approvals.magic_title')} · ${summary.pr_no}`
                        : t('approvals.magic_title')
                }
            />

            <div className="min-h-screen bg-background px-4 py-6 text-foreground">
                <main className="mx-auto max-w-xl space-y-5">
                    <header className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                {summary?.organization_name ?? 'Pengadaan'}
                            </p>
                            <h1 className="text-xl font-semibold">
                                {t('approvals.magic_title')}
                            </h1>
                        </div>
                        <LocaleToggle />
                    </header>

                    {state === 'invalid' && (
                        <Card>
                            <CardContent className="flex items-start gap-3 py-6">
                                <ShieldAlert
                                    className="mt-0.5 size-6 shrink-0 text-destructive"
                                    aria-hidden="true"
                                />
                                <div>
                                    <h2 className="font-semibold">
                                        {t('approvals.magic_invalid_title')}
                                    </h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {t('approvals.magic_invalid_desc')}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {state === 'expired' && (
                        <Card>
                            <CardContent className="flex items-start gap-3 py-6">
                                <Clock
                                    className="mt-0.5 size-6 shrink-0 text-amber-600"
                                    aria-hidden="true"
                                />
                                <div>
                                    <h2 className="font-semibold">
                                        {t('approvals.magic_expired_title')}
                                    </h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {t('approvals.magic_expired_desc')}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {state === 'used' && summary && (
                        <Card className="border-primary/40">
                            <CardContent className="flex items-start gap-3 py-6">
                                <CheckCircle2
                                    className="mt-0.5 size-6 shrink-0 text-primary"
                                    aria-hidden="true"
                                />
                                <div className="space-y-1">
                                    <h2 className="font-semibold">
                                        {t('approvals.magic_used_title')}
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        {t('approvals.magic_used_desc')}
                                    </p>
                                    <div className="pt-2">
                                        <StatusBadge value={summary.status} />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {summary && state !== 'invalid' && (
                        <Card>
                            <CardHeader className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-mono text-xs text-muted-foreground">
                                        {summary.pr_no} · {t('pr.step_label')}{' '}
                                        {summary.step_no}
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                        <StatusBadge
                                            value={summary.buy_type}
                                            namespace="catalog"
                                        />
                                        {summary.over_bgt && (
                                            <Badge
                                                variant="destructive"
                                                className="gap-1"
                                            >
                                                <AlertTriangle
                                                    className="size-3"
                                                    aria-hidden="true"
                                                />
                                                Over-Budget
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                                <CardTitle className="text-lg">
                                    {summary.title}
                                </CardTitle>
                                <p className="text-xs text-muted-foreground">
                                    {summary.requester} · {summary.department}
                                    {summary.vendor
                                        ? ` · ${summary.vendor}`
                                        : ''}
                                </p>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="rounded-md border border-border bg-muted/40 p-4">
                                    <p className="text-xs text-muted-foreground">
                                        {t('pr.grand_total')}
                                    </p>
                                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                                        {formatCurrency(
                                            summary.total_amt,
                                            summary.currency,
                                        )}
                                    </p>
                                    {summary.budget &&
                                        summary.budget.has_budget && (
                                            <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                                                {t('pr.remaining_after')}:{' '}
                                                <span
                                                    className={
                                                        summary.budget
                                                            .is_over_budget
                                                            ? 'font-semibold text-destructive'
                                                            : 'font-medium text-foreground'
                                                    }
                                                >
                                                    {formatCurrency(
                                                        summary.budget
                                                            .remaining_after,
                                                        summary.budget.currency,
                                                    )}
                                                </span>
                                            </p>
                                        )}
                                </div>

                                {summary.reason && (
                                    <p className="text-sm text-muted-foreground">
                                        {summary.reason}
                                    </p>
                                )}

                                <ul className="divide-y divide-border rounded-md border border-border text-sm">
                                    {summary.items.map((item) => (
                                        <li
                                            key={item.id}
                                            className="flex items-start justify-between gap-3 px-3 py-2.5"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium">
                                                    {item.item_name}
                                                </p>
                                                <p className="text-xs text-muted-foreground tabular-nums">
                                                    {item.qty} {item.unit} ×{' '}
                                                    {formatCurrency(
                                                        item.unit_price,
                                                        summary.currency,
                                                    )}
                                                </p>
                                            </div>
                                            <span className="shrink-0 font-medium tabular-nums">
                                                {formatCurrency(
                                                    item.line_total,
                                                    summary.currency,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                {state === 'valid' && (
                                    <div className="space-y-3 pt-2">
                                        <Button
                                            type="button"
                                            disabled={form.processing}
                                            onClick={handleApprove}
                                            className="min-h-12 w-full cursor-pointer gap-2 text-base"
                                        >
                                            <Check
                                                className="size-5"
                                                aria-hidden="true"
                                            />
                                            {t('approvals.approve')}
                                        </Button>

                                        {!showRejectBox ? (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={form.processing}
                                                onClick={() =>
                                                    setShowRejectBox(true)
                                                }
                                                className="min-h-12 w-full cursor-pointer gap-2 border-destructive/40 text-base text-destructive hover:bg-destructive/10 hover:text-destructive"
                                            >
                                                <XCircle
                                                    className="size-5"
                                                    aria-hidden="true"
                                                />
                                                {t('approvals.reject')}
                                            </Button>
                                        ) : (
                                            <form
                                                action={`/approve/${token}`}
                                                method="POST"
                                                onSubmit={handleRejectSubmit}
                                                className="space-y-3 rounded-md border border-destructive/40 bg-destructive/5 p-3"
                                            >
                                                <label
                                                    htmlFor="magic-reject-note"
                                                    className="block text-sm font-medium text-foreground"
                                                >
                                                    {t(
                                                        'approvals.reject_reason_label',
                                                    )}{' '}
                                                    *
                                                </label>
                                                <textarea
                                                    id="magic-reject-note"
                                                    name="note"
                                                    rows={3}
                                                    required
                                                    aria-invalid={
                                                        form.errors.note
                                                            ? 'true'
                                                            : 'false'
                                                    }
                                                    value={form.data.note}
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'note',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder={t(
                                                        'approvals.reject_reason_placeholder',
                                                    )}
                                                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base"
                                                />
                                                {form.errors.note && (
                                                    <p
                                                        role="alert"
                                                        className="text-xs font-medium text-destructive"
                                                    >
                                                        {form.errors.note}
                                                    </p>
                                                )}
                                                <div className="flex gap-2">
                                                    <Button
                                                        type="submit"
                                                        variant="destructive"
                                                        disabled={
                                                            form.processing
                                                        }
                                                        className="min-h-12 flex-1 cursor-pointer text-base"
                                                    >
                                                        {t('approvals.reject')}
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        disabled={
                                                            form.processing
                                                        }
                                                        onClick={() =>
                                                            setShowRejectBox(
                                                                false,
                                                            )
                                                        }
                                                        className="min-h-12 cursor-pointer text-base"
                                                    >
                                                        {t('common.cancel')}
                                                    </Button>
                                                </div>
                                            </form>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </main>
            </div>
        </>
    );
}
