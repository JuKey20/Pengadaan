import { Head, useForm, usePage } from '@inertiajs/react';
import { Plus, Store } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
                <PageHeader
                    title={t('vendors.title')}
                    subtitle={t('vendors.subtitle')}
                    actions={
                        canManage ? (
                            <FormDialog
                                open={open}
                                onOpenChange={setOpen}
                                title={t('vendors.add')}
                                description={t('vendors.subtitle')}
                                action="/vendors"
                                onSubmit={handleSubmit}
                                processing={processing}
                                contentClassName="sm:max-w-xl"
                                trigger={
                                    <Button type="button">
                                        <Plus
                                            className="mr-1.5 size-4"
                                            aria-hidden="true"
                                        />
                                        {t('vendors.add')}
                                    </Button>
                                }
                            >
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <FormField
                                        id="vendor-code"
                                        name="code"
                                        label={t('vendors.code')}
                                        required
                                        value={data.code}
                                        onChange={(e) =>
                                            setData('code', e.target.value)
                                        }
                                        placeholder="VND-003"
                                        autoCorrect="off"
                                        spellCheck={false}
                                        error={errors.code}
                                    />
                                    <FormField
                                        id="vendor-name"
                                        name="name"
                                        label={t('vendors.name')}
                                        required
                                        value={data.name}
                                        onChange={(e) =>
                                            setData('name', e.target.value)
                                        }
                                        placeholder="PT Sumber Makmur"
                                        error={errors.name}
                                        className="sm:col-span-2"
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <FormField
                                        id="vendor-pic"
                                        name="contact_name"
                                        label={t('vendors.contact_name')}
                                        value={data.contact_name}
                                        onChange={(e) =>
                                            setData(
                                                'contact_name',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <FormField
                                        id="vendor-email"
                                        name="email"
                                        type="email"
                                        label={t('vendors.email')}
                                        value={data.email}
                                        onChange={(e) =>
                                            setData('email', e.target.value)
                                        }
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <FormField
                                        id="vendor-wa"
                                        name="whatsapp_number"
                                        type="tel"
                                        label={t('vendors.whatsapp')}
                                        value={data.whatsapp_number}
                                        onChange={(e) =>
                                            setData(
                                                'whatsapp_number',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="62812..."
                                    />
                                    <FormField
                                        id="vendor-tax"
                                        name="tax_id"
                                        label={t('vendors.tax_id')}
                                        value={data.tax_id}
                                        onChange={(e) =>
                                            setData('tax_id', e.target.value)
                                        }
                                    />
                                    <FormField
                                        id="vendor-terms"
                                        name="payment_terms_days"
                                        type="text"
                                        inputMode="numeric"
                                        label={t('vendors.payment_terms')}
                                        required
                                        value={data.payment_terms_days}
                                        onChange={(e) =>
                                            setData(
                                                'payment_terms_days',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <FormField
                                        id="vendor-bank"
                                        name="bank_name"
                                        label={t('vendors.bank_name')}
                                        value={data.bank_name}
                                        onChange={(e) =>
                                            setData('bank_name', e.target.value)
                                        }
                                        placeholder="BCA / Mandiri"
                                    />
                                    <FormField
                                        id="vendor-acc"
                                        name="bank_account_number"
                                        type="text"
                                        inputMode="numeric"
                                        label={t('vendors.bank_account_number')}
                                        value={data.bank_account_number}
                                        onChange={(e) =>
                                            setData(
                                                'bank_account_number',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <FormField
                                        id="vendor-holder"
                                        name="bank_account_holder"
                                        label={t('vendors.bank_account_holder')}
                                        value={data.bank_account_holder}
                                        onChange={(e) =>
                                            setData(
                                                'bank_account_holder',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </FormDialog>
                        ) : null
                    }
                />

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Store className="size-4" aria-hidden="true" />
                            {t('vendors.title')} ({vendors.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {vendors.length === 0 ? (
                            <EmptyState message={t('vendors.empty')} />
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
