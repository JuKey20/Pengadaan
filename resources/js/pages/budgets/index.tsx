import { Head, useForm, usePage } from '@inertiajs/react';
import { Plus, Wallet } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    const defaultStart = new Date(today.getFullYear(), today.getMonth(), 1)
        .toISOString()
        .slice(0, 10);
    const defaultEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0)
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
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('budgets.title')}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('budgets.subtitle')}
                        </p>
                    </div>

                    {canManage && (
                        <Dialog open={open} onOpenChange={setOpen}>
                            <DialogTrigger asChild>
                                <Button type="button">
                                    <Plus
                                        className="mr-1.5 size-4"
                                        aria-hidden="true"
                                    />
                                    {t('budgets.add')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>
                                        {t('budgets.add')}
                                    </DialogTitle>
                                    <DialogDescription>
                                        {t('budgets.subtitle')}
                                    </DialogDescription>
                                </DialogHeader>
                                <form
                                    method="POST"
                                    action="/budgets"
                                    onSubmit={handleSubmit}
                                    className="space-y-4"
                                >
                                    <div className="space-y-2">
                                        <Label htmlFor="budget-dept">
                                            {t('budgets.department')}
                                        </Label>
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
                                    </div>

                                    <fieldset className="space-y-2">
                                        <legend className="text-sm font-medium">
                                            {t('budgets.period_type')}
                                        </legend>
                                        <div className="grid grid-cols-3 gap-2">
                                            {(
                                                [
                                                    'monthly',
                                                    'quarterly',
                                                    'annual',
                                                ] as const
                                            ).map((period) => (
                                                <label
                                                    key={period}
                                                    htmlFor={`period-${period}`}
                                                    className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                                >
                                                    <input
                                                        id={`period-${period}`}
                                                        type="radio"
                                                        name="period_type"
                                                        value={period}
                                                        checked={
                                                            data.period_type ===
                                                            period
                                                        }
                                                        onChange={() =>
                                                            setData(
                                                                'period_type',
                                                                period,
                                                            )
                                                        }
                                                        className="size-4 accent-primary"
                                                    />
                                                    <span>
                                                        {t(`budgets.${period}`)}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>
                                    </fieldset>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="period-start">
                                                {t('budgets.period_start')}
                                            </Label>
                                            <Input
                                                id="period-start"
                                                name="period_start"
                                                type="date"
                                                required
                                                value={data.period_start}
                                                onChange={(e) =>
                                                    setData(
                                                        'period_start',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="period-end">
                                                {t('budgets.period_end')}
                                            </Label>
                                            <Input
                                                id="period-end"
                                                name="period_end"
                                                type="date"
                                                required
                                                value={data.period_end}
                                                onChange={(e) =>
                                                    setData(
                                                        'period_end',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="allocated-amount">
                                            {t('budgets.allocated')} (
                                            {tenant?.default_currency ?? 'IDR'})
                                        </Label>
                                        <Input
                                            id="allocated-amount"
                                            name="allocated_amount"
                                            type="text"
                                            inputMode="decimal"
                                            required
                                            value={data.allocated_amount}
                                            onChange={(e) =>
                                                setData(
                                                    'allocated_amount',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="50000000"
                                            aria-invalid={
                                                errors.allocated_amount
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            aria-describedby={
                                                errors.allocated_amount
                                                    ? 'alloc-err'
                                                    : undefined
                                            }
                                            className="min-h-11 text-base"
                                        />
                                        {errors.allocated_amount && (
                                            <p
                                                id="alloc-err"
                                                role="alert"
                                                className="text-sm text-destructive"
                                            >
                                                {errors.allocated_amount}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex justify-end gap-2 pt-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setOpen(false)}
                                        >
                                            {t('common.cancel')}
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {t('common.save')}
                                        </Button>
                                    </div>
                                </form>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>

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
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                {t('budgets.empty')}
                            </p>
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
