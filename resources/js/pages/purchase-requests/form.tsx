import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo } from 'react';
import { BudgetProgressBar } from '@/components/pengadaan/budget-progress-bar';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { RadioCardGroup } from '@/components/pengadaan/radio-card-group';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';

type DepartmentWithBudget = {
    id: number;
    code: string;
    name: string;
    budget: {
        has_budget: boolean;
        currency: string;
        allocated: number;
        committed: number;
        spent: number;
        available: number;
    };
};

type VendorOption = {
    id: number;
    code: string;
    name: string;
};

type CatalogOption = {
    id: number;
    sku: string | null;
    name: string;
    unit: string;
    buy_type: 'goods' | 'service';
    vendor_id: number | null;
    last_price: number;
};

type LineItemForm = {
    catalog_item_id: number | null;
    item_name: string;
    desc: string;
    unit: string;
    qty: string;
    unit_price: string;
};

type ExistingPrData = {
    ulid: string;
    pr_no: string;
    department_id: number;
    vendor_id: number | null;
    buy_type: 'goods' | 'service';
    title: string;
    reason: string;
    need_dt: string;
    items: LineItemForm[];
};

type PrFormPageProps = {
    mode: 'create' | 'edit';
    purchaseRequest: ExistingPrData | null;
    departments: DepartmentWithBudget[];
    vendors: VendorOption[];
    catalogItems: CatalogOption[];
};

const EMPTY_ROW: LineItemForm = {
    catalog_item_id: null,
    item_name: '',
    desc: '',
    unit: 'pcs',
    qty: '1',
    unit_price: '0',
};

export default function PurchaseRequestForm({
    mode,
    purchaseRequest,
    departments,
    vendors,
    catalogItems,
}: PrFormPageProps) {
    const { tenant } = usePage().props;
    const { t, formatCurrency } = useTranslation();

    const taxRate = tenant?.default_tax_rate ?? 11;
    const taxLabel = tenant?.tax_label ?? 'PPN';
    const currency = tenant?.default_currency ?? 'IDR';
    const budgetMode = tenant?.budget_enforcement_mode ?? 'warn';

    const { data, setData, post, patch, processing, errors, transform } =
        useForm({
            department_id: purchaseRequest
                ? String(purchaseRequest.department_id)
                : departments[0]
                  ? String(departments[0].id)
                  : '',
            vendor_id: purchaseRequest?.vendor_id
                ? String(purchaseRequest.vendor_id)
                : '',
            buy_type: (purchaseRequest?.buy_type ?? 'goods') as
                | 'goods'
                | 'service',
            title: purchaseRequest?.title ?? '',
            reason: purchaseRequest?.reason ?? '',
            need_dt: purchaseRequest?.need_dt ?? '',
            submit_now: false,
            items:
                purchaseRequest && purchaseRequest.items.length > 0
                    ? purchaseRequest.items
                    : [{ ...EMPTY_ROW }],
        });

    const parsedTotals = useMemo(() => {
        let subtotal = 0;
        for (const item of data.items) {
            const qty = Number.parseFloat(item.qty) || 0;
            const unitPrice = Number.parseFloat(item.unit_price) || 0;
            subtotal += Math.max(0, qty) * Math.max(0, unitPrice);
        }
        const roundedSubtotal = Math.round(subtotal * 100) / 100;
        const taxAmount =
            Math.round(roundedSubtotal * (taxRate / 100) * 100) / 100;
        const grandTotal =
            Math.round((roundedSubtotal + taxAmount) * 100) / 100;

        return {
            subtotal: roundedSubtotal,
            taxAmount,
            grandTotal,
        };
    }, [data.items, taxRate]);

    const selectedDepartment = useMemo(
        () =>
            departments.find(
                (dept) => String(dept.id) === data.department_id,
            ) ?? null,
        [departments, data.department_id],
    );

    const budgetPreview = useMemo(() => {
        if (!selectedDepartment || !selectedDepartment.budget.has_budget) {
            return null;
        }

        const b = selectedDepartment.budget;
        const remainingAfter =
            Math.round((b.available - parsedTotals.grandTotal) * 100) / 100;
        const projectedUsed = b.committed + b.spent + parsedTotals.grandTotal;
        const projectedPercent =
            b.allocated > 0
                ? Math.round((projectedUsed / b.allocated) * 1000) / 10
                : 0;

        return {
            allocated: b.allocated,
            available: b.available,
            remainingAfter,
            projectedPercent,
            currency: b.currency,
            isOverBudget: remainingAfter < 0,
            isBlocked: remainingAfter < 0 && budgetMode === 'block',
        };
    }, [selectedDepartment, parsedTotals.grandTotal, budgetMode]);

    const handleAddCatalogItem = (catalogIdStr: string): void => {
        const catalogId = Number.parseInt(catalogIdStr, 10);
        const found = catalogItems.find((item) => item.id === catalogId);
        if (!found) {
            return;
        }

        const newRow: LineItemForm = {
            catalog_item_id: found.id,
            item_name: found.name,
            desc: '',
            unit: found.unit,
            qty: '1',
            unit_price: String(found.last_price),
        };

        const isSingleBlankRow =
            data.items.length === 1 && data.items[0].item_name.trim() === '';

        setData('items', isSingleBlankRow ? [newRow] : [...data.items, newRow]);

        if (data.vendor_id === '' && found.vendor_id !== null) {
            setData('vendor_id', String(found.vendor_id));
        }
    };

    const handleUpdateRow = (
        index: number,
        field: keyof LineItemForm,
        value: string,
    ): void => {
        const nextItems = data.items.map((item, idx) =>
            idx === index ? { ...item, [field]: value } : item,
        );
        setData('items', nextItems);
    };

    const handleRemoveRow = (index: number): void => {
        if (data.items.length <= 1) {
            return;
        }
        setData(
            'items',
            data.items.filter((_, idx) => idx !== index),
        );
    };

    const submitWithFlag = (submitNow: boolean): void => {
        transform((current) => ({
            ...current,
            department_id: Number.parseInt(current.department_id, 10) || 0,
            vendor_id: current.vendor_id
                ? Number.parseInt(current.vendor_id, 10)
                : null,
            submit_now: submitNow,
            items: current.items.map((item) => ({
                catalog_item_id: item.catalog_item_id,
                item_name: item.item_name,
                desc: item.desc,
                unit: item.unit,
                qty: Number.parseFloat(item.qty) || 0,
                unit_price: Number.parseFloat(item.unit_price) || 0,
            })),
        }));

        if (mode === 'edit' && purchaseRequest) {
            patch(`/purchase-requests/${purchaseRequest.ulid}`);
        } else {
            post('/purchase-requests');
        }
    };

    const handleFormSubmit = (e: FormEvent): void => {
        e.preventDefault();
        submitWithFlag(true);
    };

    const pageTitle =
        mode === 'edit' && purchaseRequest
            ? `${t('pr.edit')} (${purchaseRequest.pr_no})`
            : t('pr.create');

    const errorMap = errors as Record<string, string | undefined>;

    return (
        <>
            <Head title={pageTitle} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={pageTitle}
                    subtitle={t('pr.subtitle')}
                    actions={
                        <Button
                            variant="outline"
                            asChild
                            className="min-h-11 cursor-pointer"
                        >
                            <Link href="/purchase-requests">
                                <ArrowLeft
                                    className="mr-1.5 size-4"
                                    aria-hidden="true"
                                />
                                {t('pr.back_to_list')}
                            </Link>
                        </Button>
                    }
                />

                <form
                    action={
                        mode === 'edit' && purchaseRequest
                            ? `/purchase-requests/${purchaseRequest.ulid}`
                            : '/purchase-requests'
                    }
                    method="POST"
                    onSubmit={handleFormSubmit}
                    className="grid grid-cols-1 gap-6 lg:grid-cols-12"
                >
                    <div className="space-y-6 lg:col-span-8">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('pr.pr_title')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div data-tour="pr-buy-type">
                                    <RadioCardGroup
                                        legend={t('pr.buy_type')}
                                        name="buy_type"
                                        columns={2}
                                        value={data.buy_type}
                                        onChange={(val) =>
                                            setData('buy_type', val)
                                        }
                                        options={[
                                            {
                                                value: 'goods',
                                                label: t('catalog.goods'),
                                            },
                                            {
                                                value: 'service',
                                                label: t('catalog.service'),
                                            },
                                        ]}
                                    />
                                </div>

                                <FormField
                                    id="pr-title"
                                    name="title"
                                    label={t('pr.pr_title')}
                                    required
                                    value={data.title}
                                    onChange={(e) =>
                                        setData('title', e.target.value)
                                    }
                                    placeholder={t('pr.pr_title_placeholder')}
                                    error={errors.title}
                                />

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <FormField
                                        id="pr-dept"
                                        label={t('pr.department')}
                                        required
                                        error={errors.department_id}
                                    >
                                        <select
                                            id="pr-dept"
                                            name="department_id"
                                            required
                                            aria-invalid={
                                                errors.department_id
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            value={data.department_id}
                                            onChange={(e) =>
                                                setData(
                                                    'department_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="flex min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                        >
                                            {departments.map((dept) => (
                                                <option
                                                    key={dept.id}
                                                    value={String(dept.id)}
                                                >
                                                    {dept.code} · {dept.name}
                                                </option>
                                            ))}
                                        </select>
                                    </FormField>

                                    <FormField
                                        id="pr-vendor"
                                        label={t('pr.vendor_optional')}
                                        error={errors.vendor_id}
                                    >
                                        <select
                                            id="pr-vendor"
                                            name="vendor_id"
                                            aria-invalid={
                                                errors.vendor_id
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            value={data.vendor_id}
                                            onChange={(e) =>
                                                setData(
                                                    'vendor_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="flex min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                        >
                                            <option value="">
                                                {t('pr.vendor_none')}
                                            </option>
                                            {vendors.map((vendor) => (
                                                <option
                                                    key={vendor.id}
                                                    value={String(vendor.id)}
                                                >
                                                    {vendor.code} ·{' '}
                                                    {vendor.name}
                                                </option>
                                            ))}
                                        </select>
                                    </FormField>

                                    <FormField
                                        id="pr-need-dt"
                                        name="need_dt"
                                        type="date"
                                        label={t('pr.need_date')}
                                        value={data.need_dt}
                                        onChange={(e) =>
                                            setData('need_dt', e.target.value)
                                        }
                                        error={errors.need_dt}
                                    />
                                </div>

                                <FormField
                                    id="pr-reason"
                                    label={t('pr.reason')}
                                    error={errors.reason}
                                >
                                    <textarea
                                        id="pr-reason"
                                        name="reason"
                                        rows={3}
                                        aria-invalid={
                                            errors.reason ? 'true' : 'false'
                                        }
                                        value={data.reason}
                                        onChange={(e) =>
                                            setData('reason', e.target.value)
                                        }
                                        placeholder={t('pr.reason_placeholder')}
                                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                    />
                                </FormField>
                            </CardContent>
                        </Card>

                        <Card data-tour="pr-items-section">
                            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <CardTitle className="text-base">
                                    {t('pr.items_heading')}
                                </CardTitle>
                                <div className="flex flex-wrap items-center gap-2">
                                    {catalogItems.length > 0 && (
                                        <div>
                                            <label
                                                htmlFor="catalog-quick-add"
                                                className="sr-only"
                                            >
                                                {t('pr.add_from_catalog')}
                                            </label>
                                            <select
                                                id="catalog-quick-add"
                                                value=""
                                                onChange={(e) =>
                                                    handleAddCatalogItem(
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-sm"
                                            >
                                                <option value="">
                                                    {t(
                                                        'pr.catalog_placeholder',
                                                    )}
                                                </option>
                                                {catalogItems.map((cat) => (
                                                    <option
                                                        key={cat.id}
                                                        value={String(cat.id)}
                                                    >
                                                        {cat.name} (
                                                        {formatCurrency(
                                                            cat.last_price,
                                                            currency,
                                                        )}
                                                        /{cat.unit})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            setData('items', [
                                                ...data.items,
                                                { ...EMPTY_ROW },
                                            ])
                                        }
                                        className="min-h-11 cursor-pointer gap-1.5"
                                    >
                                        <Plus
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        {t('pr.add_free_row')}
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {errorMap.items && (
                                    <p
                                        role="alert"
                                        className="text-sm font-medium text-destructive"
                                    >
                                        {errorMap.items}
                                    </p>
                                )}

                                {data.items.map((row, idx) => {
                                    const lineTotal =
                                        (Number.parseFloat(row.qty) || 0) *
                                        (Number.parseFloat(row.unit_price) ||
                                            0);

                                    return (
                                        <div
                                            key={idx}
                                            className="grid grid-cols-1 gap-3 rounded-md border border-border bg-muted/20 p-3 sm:grid-cols-12"
                                        >
                                            <div className="sm:col-span-4">
                                                <label
                                                    htmlFor={`item-name-${idx}`}
                                                    className="mb-1 block text-xs font-medium text-muted-foreground"
                                                >
                                                    {t('pr.item_name')} *
                                                </label>
                                                <Input
                                                    id={`item-name-${idx}`}
                                                    name={`items[${idx}][item_name]`}
                                                    required
                                                    aria-invalid={
                                                        errorMap[
                                                            `items.${idx}.item_name`
                                                        ]
                                                            ? 'true'
                                                            : 'false'
                                                    }
                                                    value={row.item_name}
                                                    onChange={(e) =>
                                                        handleUpdateRow(
                                                            idx,
                                                            'item_name',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="min-h-11 text-base md:text-sm"
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label
                                                    htmlFor={`item-unit-${idx}`}
                                                    className="mb-1 block text-xs font-medium text-muted-foreground"
                                                >
                                                    {t('pr.unit')} *
                                                </label>
                                                <Input
                                                    id={`item-unit-${idx}`}
                                                    name={`items[${idx}][unit]`}
                                                    required
                                                    value={row.unit}
                                                    onChange={(e) =>
                                                        handleUpdateRow(
                                                            idx,
                                                            'unit',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="min-h-11 text-base md:text-sm"
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label
                                                    htmlFor={`item-qty-${idx}`}
                                                    className="mb-1 block text-xs font-medium text-muted-foreground"
                                                >
                                                    {t('pr.qty')} *
                                                </label>
                                                <Input
                                                    id={`item-qty-${idx}`}
                                                    name={`items[${idx}][qty]`}
                                                    type="text"
                                                    inputMode="decimal"
                                                    required
                                                    value={row.qty}
                                                    onChange={(e) =>
                                                        handleUpdateRow(
                                                            idx,
                                                            'qty',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="min-h-11 text-right text-base tabular-nums md:text-sm"
                                                />
                                            </div>

                                            <div className="sm:col-span-3">
                                                <label
                                                    htmlFor={`item-price-${idx}`}
                                                    className="mb-1 block text-xs font-medium text-muted-foreground"
                                                >
                                                    {t('pr.unit_price')} *
                                                </label>
                                                <Input
                                                    id={`item-price-${idx}`}
                                                    name={`items[${idx}][unit_price]`}
                                                    type="text"
                                                    inputMode="decimal"
                                                    required
                                                    value={row.unit_price}
                                                    onChange={(e) =>
                                                        handleUpdateRow(
                                                            idx,
                                                            'unit_price',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="min-h-11 text-right text-base tabular-nums md:text-sm"
                                                />
                                            </div>

                                            <div className="flex items-end justify-between gap-2 sm:col-span-1 sm:justify-end">
                                                <span className="text-xs font-medium tabular-nums sm:hidden">
                                                    {formatCurrency(
                                                        lineTotal,
                                                        currency,
                                                    )}
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    disabled={
                                                        data.items.length <= 1
                                                    }
                                                    aria-label={t(
                                                        'common.delete',
                                                    )}
                                                    onClick={() =>
                                                        handleRemoveRow(idx)
                                                    }
                                                    className="min-h-11 min-w-11 cursor-pointer text-destructive hover:text-destructive"
                                                >
                                                    <Trash2
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                </Button>
                                            </div>

                                            <div className="hidden justify-end text-xs text-muted-foreground tabular-nums sm:col-span-12 sm:flex">
                                                {t('pr.line_total')}:{' '}
                                                <span className="ml-1 font-medium text-foreground">
                                                    {formatCurrency(
                                                        lineTotal,
                                                        currency,
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6 lg:col-span-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('pr.budget_impact')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div
                                    data-tour="pr-budget-guardrail"
                                    className="space-y-4"
                                >
                                    {budgetPreview ? (
                                        <>
                                            <BudgetProgressBar
                                                allocated={
                                                    budgetPreview.allocated
                                                }
                                                available={
                                                    budgetPreview.remainingAfter
                                                }
                                                utilizationPercent={
                                                    budgetPreview.projectedPercent
                                                }
                                                currency={
                                                    budgetPreview.currency
                                                }
                                                label={t('pr.remaining_after')}
                                            />

                                            {budgetPreview.isOverBudget && (
                                                <div
                                                    role="alert"
                                                    className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                                                >
                                                    <AlertTriangle
                                                        className="mt-0.5 size-4 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        {budgetPreview.isBlocked
                                                            ? t(
                                                                  'pr.over_budget_block',
                                                              )
                                                            : t(
                                                                  'pr.over_budget_warn',
                                                              )}
                                                    </span>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            {t('pr.no_active_budget')}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2 border-t border-border pt-4 text-sm tabular-nums">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            {t('pr.subtotal')}
                                        </span>
                                        <span>
                                            {formatCurrency(
                                                parsedTotals.subtotal,
                                                currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            {taxLabel} ({taxRate}%)
                                        </span>
                                        <span>
                                            {formatCurrency(
                                                parsedTotals.taxAmount,
                                                currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                                        <span>{t('pr.grand_total')}</span>
                                        <span>
                                            {formatCurrency(
                                                parsedTotals.grandTotal,
                                                currency,
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div
                                    data-tour="pr-submit-actions"
                                    className="flex flex-col gap-2 pt-2"
                                >
                                    <Button
                                        type="submit"
                                        disabled={processing}
                                        className="min-h-11 w-full cursor-pointer"
                                    >
                                        {t('pr.submit_for_approval')}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={processing}
                                        onClick={() => submitWithFlag(false)}
                                        className="min-h-11 w-full cursor-pointer"
                                    >
                                        {t('pr.save_draft')}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </form>
            </div>
        </>
    );
}

PurchaseRequestForm.layout = {
    breadcrumbs: [
        { title: 'Purchase Requests', href: '/purchase-requests' },
        { title: 'Form', href: '/purchase-requests/create' },
    ],
};
