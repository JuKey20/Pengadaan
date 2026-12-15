import { Head, Link, router } from '@inertiajs/react';
import { Eye, Search, ShieldCheck } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { PageHeader } from '@/components/pengadaan/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/use-translation';

type AuditLogRow = {
    id: number;
    actor_label: string;
    event: string;
    model_type: string;
    model_id: number;
    old_json: Record<string, unknown> | null;
    new_json: Record<string, unknown> | null;
    ip_addr: string | null;
    created_at: string;
};

type AuditLogsIndexProps = {
    logs: {
        data: AuditLogRow[];
        current_page: number;
        last_page: number;
        total: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    availableEvents: string[];
    filters: {
        event: string;
        q: string;
        date_from: string;
        date_to: string;
    };
};

export default function AuditLogsIndex({
    logs,
    availableEvents,
    filters,
}: AuditLogsIndexProps) {
    const { t } = useTranslation();

    const [query, setQuery] = useState(filters.q);
    const [eventFilter, setEventFilter] = useState(filters.event);
    const [dateFrom, setDateFrom] = useState(filters.date_from);
    const [dateTo, setDateTo] = useState(filters.date_to);
    const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);

    const handleFilterSubmit = (e: FormEvent): void => {
        e.preventDefault();
        router.get(
            '/audit-logs',
            {
                q: query,
                event: eventFilter,
                date_from: dateFrom,
                date_to: dateTo,
            },
            { preserveState: true, replace: true },
        );
    };

    const formatTimestamp = (iso: string): string => {
        const parsed = new Date(iso);
        if (Number.isNaN(parsed.getTime())) {
            return iso;
        }
        return parsed.toISOString().replace('T', ' ').slice(0, 19);
    };

    const pageInfo = t('audit_logs.page_info')
        .replace(':current', String(logs.current_page))
        .replace(':last', String(logs.last_page))
        .replace(':total', String(logs.total));

    return (
        <>
            <Head title={t('audit_logs.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('audit_logs.title')}
                    subtitle={t('audit_logs.subtitle')}
                    actions={
                        <Badge
                            variant="outline"
                            className="gap-1.5 px-3 py-1.5 text-xs font-medium"
                        >
                            <ShieldCheck
                                className="size-3.5 text-primary"
                                aria-hidden="true"
                            />
                            {t('audit_logs.immutable_badge')}
                        </Badge>
                    }
                />

                <search>
                    <form
                        onSubmit={handleFilterSubmit}
                        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
                    >
                        <div className="relative lg:col-span-4">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t('audit_logs.search_placeholder')}
                                className="h-11 w-full rounded-md border border-input bg-background pr-3 pl-9 text-sm"
                            />
                        </div>

                        <div className="lg:col-span-3">
                            <select
                                aria-label={t('audit_logs.col_event')}
                                value={eventFilter}
                                onChange={(e) => setEventFilter(e.target.value)}
                                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                            >
                                <option value="all">
                                    {t('audit_logs.all_events')}
                                </option>
                                {availableEvents.map((evt) => (
                                    <option key={evt} value={evt}>
                                        {evt}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="lg:col-span-2">
                            <input
                                type="date"
                                aria-label={t('audit_logs.date_from')}
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums"
                            />
                        </div>

                        <div className="lg:col-span-2">
                            <input
                                type="date"
                                aria-label={t('audit_logs.date_to')}
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums"
                            />
                        </div>

                        <div className="lg:col-span-1">
                            <Button
                                type="submit"
                                variant="secondary"
                                className="min-h-11 w-full cursor-pointer"
                            >
                                Filter
                            </Button>
                        </div>
                    </form>
                </search>

                <Card>
                    <CardContent className="p-0">
                        {logs.data.length === 0 ? (
                            <div className="p-6">
                                <EmptyState message={t('audit_logs.empty')} />
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">
                                                {t('audit_logs.col_time')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('audit_logs.col_actor')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('audit_logs.col_event')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('audit_logs.col_target')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('audit_logs.col_ip')}
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium">
                                                {t('common.actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {logs.data.map((log) => (
                                            <tr
                                                key={log.id}
                                                className="hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                                                    {formatTimestamp(
                                                        log.created_at,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 font-medium">
                                                    {log.actor_label}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        variant="outline"
                                                        className="font-mono text-xs"
                                                    >
                                                        {log.event}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                                                    {log.model_type} #
                                                    {log.model_id}
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs text-muted-foreground tabular-nums">
                                                    {log.ip_addr ?? '-'}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            setSelectedLog(log)
                                                        }
                                                        className="min-h-10 cursor-pointer gap-1.5"
                                                    >
                                                        <Eye
                                                            className="size-3.5"
                                                            aria-hidden="true"
                                                        />
                                                        {t(
                                                            'audit_logs.view_diff',
                                                        )}
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {logs.total > 0 && (
                    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                        <p className="text-xs text-muted-foreground tabular-nums">
                            {pageInfo}
                        </p>
                        <div className="flex items-center gap-2">
                            {logs.prev_page_url ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="min-h-10 cursor-pointer"
                                >
                                    <Link href={logs.prev_page_url}>
                                        {t('audit_logs.prev_page')}
                                    </Link>
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled
                                    className="min-h-10"
                                >
                                    {t('audit_logs.prev_page')}
                                </Button>
                            )}
                            {logs.next_page_url ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="min-h-10 cursor-pointer"
                                >
                                    <Link href={logs.next_page_url}>
                                        {t('audit_logs.next_page')}
                                    </Link>
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled
                                    className="min-h-10"
                                >
                                    {t('audit_logs.next_page')}
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                <Dialog
                    open={selectedLog !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedLog(null);
                        }
                    }}
                >
                    <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>
                                {t('audit_logs.diff_title')}
                            </DialogTitle>
                            {selectedLog && (
                                <DialogDescription className="font-mono text-xs">
                                    {selectedLog.event} ·{' '}
                                    {selectedLog.actor_label} ·{' '}
                                    {formatTimestamp(selectedLog.created_at)}
                                </DialogDescription>
                            )}
                        </DialogHeader>

                        {selectedLog && (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                                        {t('audit_logs.old_values')}
                                    </p>
                                    <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs">
                                        {selectedLog.old_json
                                            ? JSON.stringify(
                                                  selectedLog.old_json,
                                                  null,
                                                  2,
                                              )
                                            : t('audit_logs.no_payload')}
                                    </pre>
                                </div>
                                <div className="space-y-1.5">
                                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                                        {t('audit_logs.new_values')}
                                    </p>
                                    <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs">
                                        {selectedLog.new_json
                                            ? JSON.stringify(
                                                  selectedLog.new_json,
                                                  null,
                                                  2,
                                              )
                                            : t('audit_logs.no_payload')}
                                    </pre>
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

AuditLogsIndex.layout = {
    breadcrumbs: [{ title: 'Audit Logs', href: '/audit-logs' }],
};
