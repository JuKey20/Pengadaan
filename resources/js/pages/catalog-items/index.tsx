import { Head, useForm, usePage } from '@inertiajs/react';
import { Package, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { RadioCardGroup } from '@/components/pengadaan/radio-card-group';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type CatalogItemRow = {
    id: number;
    sku: string | null;
    name: string;
    description: string | null;
    unit: string;
    purchase_type: 'goods' | 'service';
    currency: string;
    last_unit_price: number;
    is_active: boolean;
    default_vendor: { id: number; code: string; name: string } | null;
};

type VendorOption = {
    id: number;
    code: string;
    name: string;
};

type CatalogPageProps = {
    items: CatalogItemRow[];
    vendors: VendorOption[];
};

export default function CatalogItemsIndex({
    items,
    vendors,
}: CatalogPageProps) {
    const { tenant } = usePage().props;
    const { t, formatCurrency } = useTranslation();
    const [open, setOpen] = useState(false);

    const canManage = tenant?.permissions.can_manage_master_data ?? false;

    const { data, setData, post, processing, errors, reset } = useForm({
        sku: '',
        name: '',
        unit: 'pcs',
        purchase_type: 'goods' as 'goods' | 'service',
        default_vendor_id: '',
        last_unit_price: '0',
        description: '',
    });

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/catalog-items', {
            onSuccess: () => {
                toast.success(t('catalog.created'));
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <>
            <Head title={t('catalog.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('catalog.title')}
                    subtitle={t('catalog.subtitle')}
                    actions={
                        canManage ? (
                            <FormDialog
                                open={open}
                                onOpenChange={setOpen}
                                title={t('catalog.add')}
                                description={t('catalog.subtitle')}
                                action="/catalog-items"
                                onSubmit={handleSubmit}
                                processing={processing}
                                trigger={
                                    <Button type="button">
                                        <Plus
                                            className="mr-1.5 size-4"
                                            aria-hidden="true"
                                        />
                                        {t('catalog.add')}
                                    </Button>
                                }
                            >
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <FormField
                                        id="cat-sku"
                                        name="sku"
                                        label={t('catalog.sku')}
                                        value={data.sku}
                                        onChange={(e) =>
                                            setData('sku', e.target.value)
                                        }
                                        placeholder="CUP-16OZ"
                                        autoCorrect="off"
                                        spellCheck={false}
                                    />
                                    <FormField
                                        id="cat-name"
                                        name="name"
                                        label={t('catalog.name')}
                                        required
                                        value={data.name}
                                        onChange={(e) =>
                                            setData('name', e.target.value)
                                        }
                                        error={errors.name}
                                        className="sm:col-span-2"
                                    />
                                </div>

                                <RadioCardGroup
                                    legend={t('catalog.purchase_type')}
                                    name="purchase_type"
                                    value={data.purchase_type}
                                    onChange={(val) =>
                                        setData('purchase_type', val)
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

                                <div className="grid grid-cols-2 gap-3">
                                    <FormField
                                        id="cat-unit"
                                        name="unit"
                                        label={t('catalog.unit')}
                                        required
                                        value={data.unit}
                                        onChange={(e) =>
                                            setData('unit', e.target.value)
                                        }
                                        placeholder="pcs / kg / dus / bulan"
                                    />
                                    <FormField
                                        id="cat-price"
                                        name="last_unit_price"
                                        type="text"
                                        inputMode="decimal"
                                        label={t('catalog.last_unit_price')}
                                        required
                                        value={data.last_unit_price}
                                        onChange={(e) =>
                                            setData(
                                                'last_unit_price',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>

                                <FormField
                                    id="cat-vendor"
                                    label={t('catalog.default_vendor')}
                                >
                                    <select
                                        id="cat-vendor"
                                        name="default_vendor_id"
                                        value={data.default_vendor_id}
                                        onChange={(e) =>
                                            setData(
                                                'default_vendor_id',
                                                e.target.value,
                                            )
                                        }
                                        className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base"
                                    >
                                        <option value="">
                                            {t('common.none')}
                                        </option>
                                        {vendors.map((v) => (
                                            <option key={v.id} value={v.id}>
                                                [{v.code}] {v.name}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>
                            </FormDialog>
                        ) : null
                    }
                />

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Package className="size-4" aria-hidden="true" />
                            {t('catalog.title')} ({items.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {items.length === 0 ? (
                            <EmptyState message={t('catalog.empty')} />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b text-xs text-muted-foreground uppercase">
                                            <th className="pb-2 font-medium">
                                                {t('catalog.name')}
                                            </th>
                                            <th className="pb-2 font-medium">
                                                {t('catalog.purchase_type')}
                                            </th>
                                            <th className="pb-2 font-medium">
                                                {t('catalog.default_vendor')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                {t('catalog.last_unit_price')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {items.map((item) => (
                                            <tr key={item.id}>
                                                <td className="py-3 pr-3">
                                                    <p className="font-medium">
                                                        {item.name}
                                                    </p>
                                                    <p className="font-mono text-xs text-muted-foreground">
                                                        {item.sku ?? 'NO-SKU'} ·{' '}
                                                        {item.unit}
                                                    </p>
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <StatusBadge
                                                        value={
                                                            item.purchase_type
                                                        }
                                                        namespace="catalog"
                                                    />
                                                </td>
                                                <td className="py-3 pr-3 text-muted-foreground">
                                                    {item.default_vendor
                                                        ?.name ?? '-'}
                                                </td>
                                                <td className="py-3 text-right font-medium tabular-nums">
                                                    {formatCurrency(
                                                        item.last_unit_price,
                                                        item.currency,
                                                    )}{' '}
                                                    / {item.unit}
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

CatalogItemsIndex.layout = {
    breadcrumbs: [{ title: 'Item Catalog', href: '/catalog-items' }],
};
