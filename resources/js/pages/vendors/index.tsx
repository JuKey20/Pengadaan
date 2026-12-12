import { Head, useForm, usePage } from '@inertiajs/react';
import { Plus, Store } from 'lucide-react';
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

type VendorRow = {
    id: number;
    code: string;
    name: string;
    contact_name: string | null;
    email: string | null;
    whatsapp_number: string | null;
    tax_id: string | null;
    bank_name: string | null;
    bank_account_number: string | null;
    payment_terms_days: number;
    is_active: boolean;
    purchase_orders_count: number;
};

type VendorsPageProps = {
    vendors: VendorRow[];
};

export default function VendorsIndex({ vendors }: VendorsPageProps) {
    const { tenant } = usePage().props;
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    const canManage = tenant?.permissions.can_manage_master_data ?? false;

    const { data, setData, post, processing, errors, reset } = useForm({
        code: '',
        name: '',
        contact_name: '',
        email: '',
        whatsapp_number: '',
        tax_id: '',
        payment_terms_days: '14',
        bank_name: '',
        bank_account_number: '',
        bank_account_holder: '',
        address: '',
    });

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/vendors', {
            onSuccess: () => {
                toast.success(t('vendors.created'));
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <>
            <Head title={t('vendors.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('vendors.title')}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('vendors.subtitle')}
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
                                    {t('vendors.add')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                                <DialogHeader>
                                    <DialogTitle>
                                        {t('vendors.add')}
                                    </DialogTitle>
                                    <DialogDescription>
                                        {t('vendors.subtitle')}
                                    </DialogDescription>
                                </DialogHeader>
                                <form
                                    method="POST"
                                    action="/vendors"
                                    onSubmit={handleSubmit}
                                    className="space-y-4"
                                >
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-code">
                                                {t('vendors.code')}
                                            </Label>
                                            <Input
                                                id="vendor-code"
                                                name="code"
                                                required
                                                value={data.code}
                                                onChange={(e) =>
                                                    setData(
                                                        'code',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="VND-003"
                                                autoCorrect="off"
                                                spellCheck={false}
                                                aria-invalid={
                                                    errors.code
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                aria-describedby={
                                                    errors.code
                                                        ? 'vendor-code-err'
                                                        : undefined
                                                }
                                                className="min-h-11 text-base"
                                            />
                                            {errors.code && (
                                                <p
                                                    id="vendor-code-err"
                                                    role="alert"
                                                    className="text-sm text-destructive"
                                                >
                                                    {errors.code}
                                                </p>
                                            )}
                                        </div>
                                        <div className="space-y-2 sm:col-span-2">
                                            <Label htmlFor="vendor-name">
                                                {t('vendors.name')}
                                            </Label>
                                            <Input
                                                id="vendor-name"
                                                name="name"
                                                required
                                                value={data.name}
                                                onChange={(e) =>
                                                    setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="PT Sumber Makmur"
                                                aria-invalid={
                                                    errors.name
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                aria-describedby={
                                                    errors.name
                                                        ? 'vendor-name-err'
                                                        : undefined
                                                }
                                                className="min-h-11 text-base"
                                            />
                                            {errors.name && (
                                                <p
                                                    id="vendor-name-err"
                                                    role="alert"
                                                    className="text-sm text-destructive"
                                                >
                                                    {errors.name}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-pic">
                                                {t('vendors.contact_name')}
                                            </Label>
                                            <Input
                                                id="vendor-pic"
                                                name="contact_name"
                                                value={data.contact_name}
                                                onChange={(e) =>
                                                    setData(
                                                        'contact_name',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-email">
                                                {t('vendors.email')}
                                            </Label>
                                            <Input
                                                id="vendor-email"
                                                name="email"
                                                type="email"
                                                value={data.email}
                                                onChange={(e) =>
                                                    setData(
                                                        'email',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-wa">
                                                {t('vendors.whatsapp')}
                                            </Label>
                                            <Input
                                                id="vendor-wa"
                                                name="whatsapp_number"
                                                type="tel"
                                                value={data.whatsapp_number}
                                                onChange={(e) =>
                                                    setData(
                                                        'whatsapp_number',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="62812..."
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-tax">
                                                {t('vendors.tax_id')}
                                            </Label>
                                            <Input
                                                id="vendor-tax"
                                                name="tax_id"
                                                value={data.tax_id}
                                                onChange={(e) =>
                                                    setData(
                                                        'tax_id',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-terms">
                                                {t('vendors.payment_terms')}
                                            </Label>
                                            <Input
                                                id="vendor-terms"
                                                name="payment_terms_days"
                                                type="text"
                                                inputMode="numeric"
                                                required
                                                value={data.payment_terms_days}
                                                onChange={(e) =>
                                                    setData(
                                                        'payment_terms_days',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-bank">
                                                {t('vendors.bank_name')}
                                            </Label>
                                            <Input
                                                id="vendor-bank"
                                                name="bank_name"
                                                value={data.bank_name}
                                                onChange={(e) =>
                                                    setData(
                                                        'bank_name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="BCA / Mandiri"
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-acc">
                                                {t(
                                                    'vendors.bank_account_number',
                                                )}
                                            </Label>
                                            <Input
                                                id="vendor-acc"
                                                name="bank_account_number"
                                                type="text"
                                                inputMode="numeric"
                                                value={data.bank_account_number}
                                                onChange={(e) =>
                                                    setData(
                                                        'bank_account_number',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="vendor-holder">
                                                {t(
                                                    'vendors.bank_account_holder',
                                                )}
                                            </Label>
                                            <Input
                                                id="vendor-holder"
                                                name="bank_account_holder"
                                                value={data.bank_account_holder}
                                                onChange={(e) =>
                                                    setData(
                                                        'bank_account_holder',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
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
                            <Store className="size-4" aria-hidden="true" />
                            {t('vendors.title')} ({vendors.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {vendors.length === 0 ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                {t('vendors.empty')}
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b text-xs text-muted-foreground uppercase">
                                            <th className="pb-2 font-medium">
                                                {t('vendors.name')}
                                            </th>
                                            <th className="pb-2 font-medium">
                                                {t('vendors.contact_name')}
                                            </th>
                                            <th className="pb-2 font-medium">
                                                {t('vendors.bank_name')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                {t('vendors.payment_terms')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                PO
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {vendors.map((vendor) => (
                                            <tr key={vendor.id}>
                                                <td className="py-3 pr-3">
                                                    <p className="font-medium">
                                                        {vendor.name}
                                                    </p>
                                                    <p className="font-mono text-xs text-muted-foreground">
                                                        {vendor.code}
                                                    </p>
                                                </td>
                                                <td className="py-3 pr-3 text-muted-foreground">
                                                    <p>
                                                        {vendor.contact_name ??
                                                            '-'}
                                                    </p>
                                                    <p className="text-xs">
                                                        {vendor.email ??
                                                            vendor.whatsapp_number ??
                                                            '-'}
                                                    </p>
                                                </td>
                                                <td className="py-3 pr-3 text-xs text-muted-foreground">
                                                    {vendor.bank_name
                                                        ? `${vendor.bank_name} · ${vendor.bank_account_number ?? ''}`
                                                        : '-'}
                                                </td>
                                                <td className="py-3 pr-3 text-right tabular-nums">
                                                    NET{' '}
                                                    {vendor.payment_terms_days}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <Badge variant="secondary">
                                                        {
                                                            vendor.purchase_orders_count
                                                        }
                                                    </Badge>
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

VendorsIndex.layout = {
    breadcrumbs: [{ title: 'Vendors', href: '/vendors' }],
};
