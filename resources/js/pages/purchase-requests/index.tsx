import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, Plus, Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { PageHeader } from '@/components/pengadaan/page-header';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';

type PurchaseRequestRow = {
    ulid: string;
    pr_no: string;
    title: string;
    buy_type: 'goods' | 'service';
    department: { id: number; code: string; name: string } | null;
    requester: string | null;
    vendor: string | null;
    currency: string;
    total_amt: number;
    status: string;
    over_bgt: boolean;
    current_approver: string | null;
    created_at: string | null;
};

type PurchaseRequestsIndexProps = {
    purchaseRequests: PurchaseRequestRow[];
    filters: {
        status: string;
        buy_type: string;
        q: string;
    };
};

export default function PurchaseRequestsIndex({
    purchaseRequests,
    filters,
}: PurchaseRequestsIndexProps) {
    const { t, formatCurrency } = useTranslation();
    const [status, setStatus] = useState(filters.status);
    const [buyType, setBuyType] = useState(filters.buy_type);
    const [query, setQuery] = useState(filters.q);

    const handleFilterSubmit = (e: FormEvent): void => {
        e.preventDefault();
        router.get(
            '/purchase-requests',
            {
                status: status !== 'all' ? status : undefined,
                buy_type: buyType !== 'all' ? buyType : undefined,
                q: query.trim() !== '' ? query.trim() : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title={t('pr.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('pr.title')}
                    subtitle={t('pr.subtitle')}
                    actions={
                        <Button asChild className="min-h-11 cursor-pointer">
                            <Link href="/purchase-requests/create">
                                <Plus
                                    className="mr-1.5 size-4"
                                    aria-hidden="true"
                                />
                                {t('pr.create')}
                            </Link>
                        </Button>
                    }
                />

                <Card>
                    <CardContent className="pt-6">
                        <search>
                            <form
                                action="/purchase-requests"
                                method="GET"
                                onSubmit={handleFilterSubmit}
                                className="grid grid-cols-1 gap-3 md:grid-cols-12"
                            >
                                <div className="md:col-span-5">
                                    <label
                                        htmlFor="pr-search"
                                        className="sr-only"
                                    >
                                        {t('pr.search_placeholder')}
                                    </label>
                                    <Input
                                        id="pr-search"
                                        name="q"
                                        type="search"
                                        value={query}
                                        onChange={(e) =>
                                            setQuery(e.target.value)
                                        }
                                        placeholder={t('pr.search_placeholder')}
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        className="min-h-11 text-base md:text-sm"
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <label
                                        htmlFor="pr-status-filter"
                                        className="sr-only"
                                    >
                                        {t('pr.filter_all_status')}
                                    </label>
                                    <select
                                        id="pr-status-filter"
                                        name="status"
                                        value={status}
                                        onChange={(e) =>
                                            setStatus(e.target.value)
                                        }
                                        className="flex min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                    >
                                        <option value="all">
                                            {t('pr.filter_all_status')}
                                        </option>
                                        <option value="draft">
                                            {t('status.draft')}
                                        </option>
                                        <option value="pending_approval">
                                            {t('status.pending_approval')}
                                        </option>
                                        <option value="approved">
                                            {t('status.approved')}
                                        </option>
                                        <option value="rejected">
                                            {t('status.rejected')}
                                        </option>
                                        <option value="cancelled">
                                            {t('status.cancelled')}
                                        </option>
                                        <option value="converted_to_po">
                                            {t('status.converted_to_po')}
                                        </option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <label
                                        htmlFor="pr-type-filter"
                                        className="sr-only"
                                    >
                                        {t('pr.filter_all_types')}
                                    </label>
                                    <select
                                        id="pr-type-filter"
                                        name="buy_type"
                                        value={buyType}
                                        onChange={(e) =>
                                            setBuyType(e.target.value)
                                        }
                                        className="flex min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                    >
                                        <option value="all">
                                            {t('pr.filter_all_types')}
                                        </option>
                                        <option value="goods">
                                            {t('catalog.goods')}
                                        </option>
                                        <option value="service">
                                            {t('catalog.service')}
                                        </option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <Button
                                        type="submit"
                                        variant="secondary"
                                        className="min-h-11 w-full cursor-pointer gap-1.5"
                                    >
                                        <Search
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Filter
                                    </Button>
                                </div>
                            </form>
                        </search>
                    </CardContent>
                </Card>

                {purchaseRequests.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 py-6">
                            <EmptyState message={t('pr.empty')} />
                            <Button asChild className="min-h-11 cursor-pointer">
                                <Link href="/purchase-requests/create">
                                    <Plus
                                        className="mr-1.5 size-4"
                                        aria-hidden="true"
                                    />
                                    {t('pr.create')}
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">
                                                {t('pr.number')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('pr.pr_title')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('pr.department')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('pr.buy_type')}
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium">
                                                {t('pr.grand_total')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {purchaseRequests.map((pr) => (
                                            <tr
                                                key={pr.ulid}
                                                className="transition-colors hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3 font-mono text-xs font-medium whitespace-nowrap">
                                                    <Link
                                                        href={`/purchase-requests/${pr.ulid}`}
                                                        className="text-primary underline-offset-4 hover:underline"
                                                    >
                                                        {pr.pr_no}
                                                    </Link>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Link
                                                        href={`/purchase-requests/${pr.ulid}`}
                                                        className="font-medium text-foreground hover:text-primary"
                                                    >
                                                        {pr.title}
                                                    </Link>
                                                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                        {pr.requester && (
                                                            <span>
                                                                {pr.requester}
                                                            </span>
                                                        )}
                                                        {pr.vendor && (
                                                            <span>
                                                                · {pr.vendor}
                                                            </span>
                                                        )}
                                                        {pr.current_approver &&
                                                            pr.status ===
                                                                'pending_approval' && (
                                                                <span>
                                                                    ·{' '}
                                                                    {
                                                                        pr.current_approver
                                                                    }
                                                                </span>
                                                            )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                                                    {pr.department
                                                        ? `${pr.department.code} · ${pr.department.name}`
                                                        : t('common.none')}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <StatusBadge
                                                        value={pr.buy_type}
                                                        namespace="catalog"
                                                    />
                                                </td>
                                                <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                                                    {formatCurrency(
                                                        pr.total_amt,
                                                        pr.currency,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <StatusBadge
                                                            value={pr.status}
                                                        />
                                                        {pr.over_bgt && (
                                                            <Badge
                                                                variant="destructive"
                                                                className="gap-1 text-[11px]"
                                                            >
                                                                <AlertTriangle
                                                                    className="size-3"
                                                                    aria-hidden="true"
                                                                />
                                                                Over-Budget
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}

PurchaseRequestsIndex.layout = {
    breadcrumbs: [{ title: 'Purchase Requests', href: '/purchase-requests' }],
};
