import { Head, useForm, usePage } from '@inertiajs/react';
import { Plus, Wallet } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { RadioCardGroup } from '@/components/pengadaan/radio-card-group';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type BudgetRow = {
    id: number;
    department: { id: number; code: string; name: string } | null;
    period_type: 'monthly' | 'quarterly' | 'annual';
    period_start: string;
    period_end: string;
    currency: string;
    allocated: number;
    committed: number;
    spent: number;
    available: number;
    utilization_percent: number;
    notes: string | null;
};

type DepartmentOption = {
    id: number;
    code: string;
    name: string;
};

type BudgetsPageProps = {
    budgets: BudgetRow[];
    departments: DepartmentOption[];
};

export default function BudgetsIndex({
    budgets,
    departments,
}: BudgetsPageProps) {
    const { tenant } = usePage().props;
    const { t, formatCurrency } = useTranslation();
    const [open, setOpen] = useState(false);

    const canManage = tenant?.permissions.can_manage_master_data ?? false;
    const today = new Date();
    const defaultStart = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
    )
        .toISOString()
        .slice(0, 10);
    const defaultEnd = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0),
    )
        .toISOString()
        .slice(0, 10);

    const { data, setData, post, processing, errors, reset } = useForm({
        department_id: departments[0]?.id ? String(departments[0].id) : '',
        period_type: 'monthly' as 'monthly' | 'quarterly' | 'annual',
        period_start: defaultStart,
        period_end: defaultEnd,
        allocated_amount: '',
        notes: '',
    });

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/budgets', {
            onSuccess: () => {
                toast.success(t('budgets.created'));
                reset('allocated_amount', 'notes');
                setOpen(false);
            },
        });
    };

    return (
        <>
            <Head title={t('budgets.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('budgets.title')}
                    subtitle={t('budgets.subtitle')}
                    actions={
                        canManage ? (
                            <FormDialog
                                open={open}
                                onOpenChange={setOpen}
                                title={t('budgets.add')}
                                description={t('budgets.subtitle')}
                                action="/budgets"
                                onSubmit={handleSubmit}
                                processing={processing}
                                trigger={
                                    <Button type="button">
                                        <Plus
                                            className="mr-1.5 size-4"
                                            aria-hidden="true"
                                        />
                                        {t('budgets.add')}
                                    </Button>
                                }
                            >
                                <FormField
                                    id="budget-dept"
                                    label={t('budgets.department')}
                                    required
                                >
                                    <select
                                        id="budget-dept"
                                        name="department_id"
                                        required
                                        value={data.department_id}
                                        onChange={(e) =>
                                            setData(
                                                'department_id',
                                                e.target.value,
                                            )
                                        }
                                        className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base"
                                    >
                                        {departments.map((d) => (
                                            <option key={d.id} value={d.id}>
                                                [{d.code}] {d.name}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>

                                <RadioCardGroup
                                    legend={t('budgets.period_type')}
                                    name="period_type"
                                    columns={3}
                                    value={data.period_type}
                                    onChange={(val) =>
                                        setData('period_type', val)
                                    }
                                    options={[
                                        {
                                            value: 'monthly',
                                            label: t('budgets.monthly'),
                                        },
                                        {
                                            value: 'quarterly',
                                            label: t('budgets.quarterly'),
                                        },
                                        {
                                            value: 'annual',
                                            label: t('budgets.annual'),
                                        },
                                    ]}
                                />

                                <div className="grid grid-cols-2 gap-3">
                                    <FormField
                                        id="period-start"
                                        name="period_start"
                                        type="date"
                                        label={t('budgets.period_start')}
                                        required
                                        value={data.period_start}
                                        onChange={(e) =>
                                            setData(
                                                'period_start',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <FormField
                                        id="period-end"
                                        name="period_end"
                                        type="date"
                                        label={t('budgets.period_end')}
                                        required
                                        value={data.period_end}
                                        onChange={(e) =>
                                            setData(
                                                'period_end',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>

                                <FormField
                                    id="allocated-amount"
                                    name="allocated_amount"
                                    type="text"
                                    inputMode="decimal"
                                    label={`${t('budgets.allocated')} (${tenant?.default_currency ?? 'IDR'})`}
                                    required
                                    value={data.allocated_amount}
                                    onChange={(e) =>
                                        setData(
                                            'allocated_amount',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="50000000"
                                    error={errors.allocated_amount}
                                />
                            </FormDialog>
                        ) : null
                    }
                />

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Wallet className="size-4" aria-hidden="true" />
                            {t('budgets.title')}
                        </CardTitle>
                        <CardDescription>
                            Mode:{' '}
                            <Badge variant="outline">
                                {tenant?.budget_enforcement_mode?.toUpperCase()}
                            </Badge>
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {budgets.length === 0 ? (
                            <EmptyState message={t('budgets.empty')} />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b text-xs text-muted-foreground uppercase">
                                            <th className="pb-2 font-medium">
                                                {t('budgets.department')}
                                            </th>
                                            <th className="pb-2 font-medium">
                                                {t('budgets.period_range')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                {t('budgets.allocated')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                {t('budgets.committed')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                {t('budgets.spent')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                {t('budgets.available')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {budgets.map((budget) => (
                                            <tr key={budget.id}>
                                                <td className="py-3 pr-3 font-medium">
                                                    {budget.department?.name ??
                                                        '-'}
                                                    <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                                                        {
                                                            budget.department
                                                                ?.code
                                                        }
                                                    </span>
                                                </td>
                                                <td className="py-3 pr-3 text-xs text-muted-foreground">
                                                    {budget.period_start} →{' '}
                                                    {budget.period_end}
                                                </td>
                                                <td className="py-3 pr-3 text-right tabular-nums">
                                                    {formatCurrency(
                                                        budget.allocated,
                                                        budget.currency,
                                                    )}
                                                </td>
                                                <td className="py-3 pr-3 text-right text-amber-600 tabular-nums dark:text-amber-400">
                                                    {formatCurrency(
                                                        budget.committed,
                                                        budget.currency,
                                                    )}
                                                </td>
                                                <td className="py-3 pr-3 text-right tabular-nums">
                                                    {formatCurrency(
                                                        budget.spent,
                                                        budget.currency,
                                                    )}
                                                </td>
                                                <td
                                                    className={`py-3 text-right font-semibold tabular-nums ${
                                                        budget.available < 0
                                                            ? 'text-destructive'
                                                            : ''
                                                    }`}
                                                >
                                                    {formatCurrency(
                                                        budget.available,
                                                        budget.currency,
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

BudgetsIndex.layout = {
    breadcrumbs: [{ title: 'Budgets', href: '/budgets' }],
};
