import { Head, useForm, usePage } from '@inertiajs/react';
import { Package, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('catalog.title')}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('catalog.subtitle')}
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
                                    {t('catalog.add')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>
                                        {t('catalog.add')}
                                    </DialogTitle>
                                    <DialogDescription>
                                        {t('catalog.subtitle')}
                                    </DialogDescription>
                                </DialogHeader>
                                <form
                                    method="POST"
                                    action="/catalog-items"
                                    onSubmit={handleSubmit}
                                    className="space-y-4"
                                >
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="cat-sku">
                                                {t('catalog.sku')}
                                            </Label>
                                            <Input
                                                id="cat-sku"
                                                name="sku"
                                                value={data.sku}
                                                onChange={(e) =>
                                                    setData(
                                                        'sku',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="CUP-16OZ"
                                                autoCorrect="off"
                                                spellCheck={false}
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2 sm:col-span-2">
                                            <Label htmlFor="cat-name">
                                                {t('catalog.name')}
                                            </Label>
                                            <Input
                                                id="cat-name"
                                                name="name"
                                                required
                                                value={data.name}
                                                onChange={(e) =>
                                                    setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                aria-invalid={
                                                    errors.name
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                aria-describedby={
                                                    errors.name
                                                        ? 'cat-name-err'
                                                        : undefined
                                                }
                                                className="min-h-11 text-base"
                                            />
                                            {errors.name && (
                                                <p
                                                    id="cat-name-err"
                                                    role="alert"
                                                    className="text-sm text-destructive"
                                                >
                                                    {errors.name}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <fieldset className="space-y-2">
                                        <legend className="text-sm font-medium">
                                            {t('catalog.purchase_type')}
                                        </legend>
                                        <div className="grid grid-cols-2 gap-2">
                                            <label
                                                htmlFor="type-goods"
                                                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                            >
                                                <input
                                                    id="type-goods"
                                                    type="radio"
                                                    name="purchase_type"
                                                    value="goods"
                                                    checked={
                                                        data.purchase_type ===
                                                        'goods'
                                                    }
                                                    onChange={() =>
                                                        setData(
                                                            'purchase_type',
                                                            'goods',
                                                        )
                                                    }
                                                    className="size-4 accent-primary"
                                                />
                                                <span>
                                                    {t('catalog.goods')}
                                                </span>
                                            </label>
                                            <label
                                                htmlFor="type-service"
                                                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                            >
                                                <input
                                                    id="type-service"
                                                    type="radio"
                                                    name="purchase_type"
                                                    value="service"
                                                    checked={
                                                        data.purchase_type ===
                                                        'service'
                                                    }
                                                    onChange={() =>
                                                        setData(
                                                            'purchase_type',
                                                            'service',
                                                        )
                                                    }
                                                    className="size-4 accent-primary"
                                                />
                                                <span>
                                                    {t('catalog.service')}
                                                </span>
                                            </label>
                                        </div>
                                    </fieldset>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="cat-unit">
                                                {t('catalog.unit')}
                                            </Label>
                                            <Input
                                                id="cat-unit"
                                                name="unit"
                                                required
                                                value={data.unit}
                                                onChange={(e) =>
                                                    setData(
                                                        'unit',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="pcs / kg / dus / bulan"
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="cat-price">
                                                {t('catalog.last_unit_price')}
                                            </Label>
                                            <Input
                                                id="cat-price"
                                                name="last_unit_price"
                                                type="text"
                                                inputMode="decimal"
                                                required
                                                value={data.last_unit_price}
                                                onChange={(e) =>
                                                    setData(
                                                        'last_unit_price',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="cat-vendor">
                                            {t('catalog.default_vendor')}
                                        </Label>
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
                            <Package className="size-4" aria-hidden="true" />
                            {t('catalog.title')} ({items.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {items.length === 0 ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                {t('catalog.empty')}
                            </p>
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
                                                    <Badge
                                                        variant={
                                                            item.purchase_type ===
                                                            'service'
                                                                ? 'secondary'
                                                                : 'outline'
                                                        }
                                                    >
                                                        {t(
                                                            `catalog.${item.purchase_type}`,
                                                        )}
                                                    </Badge>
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
