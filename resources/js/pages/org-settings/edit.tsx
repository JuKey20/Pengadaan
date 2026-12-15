import { Head, router, useForm } from '@inertiajs/react';
import { Trash2, Upload } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { FormField } from '@/components/pengadaan/form-field';
import { OptimizedImage } from '@/components/pengadaan/optimized-image';
import { PageHeader } from '@/components/pengadaan/page-header';
import { RadioCardGroup } from '@/components/pengadaan/radio-card-group';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import {
    compressImageBeforeUpload,
    formatByteSize,
    MAX_SINGLE_IMAGE_BYTES,
    validateUploadBatch,
} from '@/lib/image-compressor';

type OrgSettingsProps = {
    organization: {
        name: string;
        currency: 'IDR' | 'USD' | 'SGD' | 'EUR';
        locale: 'id' | 'en';
        tax_lbl: string;
        tax_pct: number;
        po_pfx: string;
        pr_pfx: string;
        grn_pfx: string;
        budget_mode: 'warn' | 'block';
        tol_pct: number;
        wa_driver: 'log' | 'fonnte' | 'meta_cloud';
        slack_url: string;
        logo_url: string | null;
    };
};

export default function OrgSettingsEdit({ organization }: OrgSettingsProps) {
    const { t } = useTranslation();
    const logoInputRef = useRef<HTMLInputElement>(null);
    const [logoBusyState, setLogoBusyState] = useState<
        'idle' | 'compressing' | 'uploading' | 'deleting'
    >('idle');
    const [logoError, setLogoError] = useState<string | null>(null);
    const [compressionSummary, setCompressionSummary] = useState<string | null>(
        null,
    );

    const { data, setData, patch, processing, errors } = useForm({
        name: organization.name,
        currency: organization.currency,
        locale: organization.locale,
        tax_lbl: organization.tax_lbl,
        tax_pct: String(organization.tax_pct),
        po_pfx: organization.po_pfx,
        pr_pfx: organization.pr_pfx,
        grn_pfx: organization.grn_pfx,
        budget_mode: organization.budget_mode,
        tol_pct: String(organization.tol_pct),
        wa_driver: organization.wa_driver,
        slack_url: organization.slack_url,
    });

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        patch('/org-settings', {
            onSuccess: () => toast.success(t('org_settings.updated')),
        });
    };

    const handleLogoSelect = async (
        e: ChangeEvent<HTMLInputElement>,
    ): Promise<void> => {
        const selectedFile = e.target.files?.[0];
        e.target.value = '';

        if (!selectedFile) {
            return;
        }

        setLogoError(null);
        setCompressionSummary(null);

        const batchError = validateUploadBatch([selectedFile]);
        if (batchError === 'unsupported_type') {
            setLogoError(t('org_settings.logo_invalid_type'));
            return;
        }

        if (batchError === 'batch_too_large') {
            setLogoError(t('org_settings.logo_too_large'));
            return;
        }

        setLogoBusyState('compressing');

        try {
            const compressed = await compressImageBeforeUpload(
                selectedFile,
                'logo',
            );

            if (compressed.file.size > MAX_SINGLE_IMAGE_BYTES) {
                setLogoError(t('org_settings.logo_too_large'));
                setLogoBusyState('idle');
                return;
            }

            const summary = t('org_settings.logo_compressed_info')
                .replace(':before', formatByteSize(compressed.originalBytes))
                .replace(':after', formatByteSize(compressed.compressedBytes));

            setLogoBusyState('uploading');

            router.post(
                '/org-settings/logo',
                { logo: compressed.file },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => {
                        setCompressionSummary(summary);
                        toast.success(t('org_settings.logo_updated'));
                    },
                    onError: (uploadErrors) => {
                        setLogoError(
                            uploadErrors.logo ??
                                t('org_settings.logo_invalid_type'),
                        );
                    },
                    onFinish: () => setLogoBusyState('idle'),
                },
            );
        } catch {
            setLogoError(t('org_settings.logo_invalid_type'));
            setLogoBusyState('idle');
        }
    };

    const handleLogoDelete = (): void => {
        setLogoError(null);
        setCompressionSummary(null);
        setLogoBusyState('deleting');

        router.delete('/org-settings/logo', {
            preserveScroll: true,
            onSuccess: () => toast.success(t('org_settings.logo_deleted')),
            onFinish: () => setLogoBusyState('idle'),
        });
    };

    const isLogoBusy = logoBusyState !== 'idle';

    return (
        <>
            <Head title={t('org_settings.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('org_settings.title')}
                    subtitle={t('org_settings.subtitle')}
                />

                <Card className="max-w-3xl">
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('org_settings.logo_title')}
                        </CardTitle>
                        <CardDescription>
                            {t('org_settings.logo_description')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            {organization.logo_url ? (
                                <div className="flex h-24 w-52 shrink-0 items-center justify-center rounded-md border border-border bg-background p-2">
                                    <OptimizedImage
                                        src={organization.logo_url}
                                        alt={organization.name}
                                        width={200}
                                        height={80}
                                        className="max-h-20 w-auto object-contain"
                                    />
                                </div>
                            ) : (
                                <div className="flex h-24 w-52 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/40 px-3 text-center text-xs text-muted-foreground">
                                    {t('org_settings.logo_empty')}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    ref={logoInputRef}
                                    id="org-logo-input"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="sr-only"
                                    disabled={isLogoBusy}
                                    onChange={handleLogoSelect}
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isLogoBusy}
                                    onClick={() =>
                                        logoInputRef.current?.click()
                                    }
                                    className="min-h-11 cursor-pointer gap-2"
                                >
                                    <Upload
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {logoBusyState === 'compressing'
                                        ? t('org_settings.logo_compressing')
                                        : logoBusyState === 'uploading'
                                          ? t('org_settings.logo_uploading')
                                          : organization.logo_url
                                            ? t('org_settings.logo_replace')
                                            : t('org_settings.logo_upload')}
                                </Button>

                                {organization.logo_url && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        disabled={isLogoBusy}
                                        onClick={handleLogoDelete}
                                        className="min-h-11 cursor-pointer gap-2 text-destructive hover:text-destructive"
                                    >
                                        <Trash2
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        {t('org_settings.logo_remove')}
                                    </Button>
                                )}
                            </div>
                        </div>

                        {compressionSummary && (
                            <p className="text-xs text-muted-foreground tabular-nums">
                                {compressionSummary}
                            </p>
                        )}

                        {logoError && (
                            <p
                                role="alert"
                                className="text-sm font-medium text-destructive"
                            >
                                {logoError}
                            </p>
                        )}
                    </CardContent>
                </Card>

                <form
                    method="POST"
                    action="/org-settings"
                    onSubmit={handleSubmit}
                    className="max-w-3xl space-y-6"
                >
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('org_settings.company_info')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                id="set-name"
                                name="name"
                                label={t('onboarding.org_name')}
                                required
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                error={errors.name}
                            />

                            <RadioCardGroup
                                legend={t('onboarding.currency')}
                                name="currency"
                                value={data.currency}
                                onChange={(val) => setData('currency', val)}
                                options={[
                                    { value: 'IDR', label: 'IDR (Rupiah)' },
                                    { value: 'USD', label: 'USD (US Dollar)' },
                                    {
                                        value: 'SGD',
                                        label: 'SGD (Singapore Dollar)',
                                    },
                                    { value: 'EUR', label: 'EUR (Euro)' },
                                ]}
                            />

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <FormField
                                    id="set-tax-lbl"
                                    name="tax_lbl"
                                    label={t('onboarding.tax_label')}
                                    required
                                    value={data.tax_lbl}
                                    onChange={(e) =>
                                        setData('tax_lbl', e.target.value)
                                    }
                                    error={errors.tax_lbl}
                                />
                                <FormField
                                    id="set-tax-pct"
                                    name="tax_pct"
                                    type="text"
                                    inputMode="decimal"
                                    label={t('onboarding.tax_rate')}
                                    required
                                    value={data.tax_pct}
                                    onChange={(e) =>
                                        setData('tax_pct', e.target.value)
                                    }
                                    error={errors.tax_pct}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('org_settings.policies')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <RadioCardGroup
                                legend={t('onboarding.budget_mode')}
                                name="budget_mode"
                                columns={1}
                                value={data.budget_mode}
                                onChange={(val) => setData('budget_mode', val)}
                                options={[
                                    {
                                        value: 'warn',
                                        label: t('onboarding.budget_warn'),
                                    },
                                    {
                                        value: 'block',
                                        label: t('onboarding.budget_block'),
                                    },
                                ]}
                            />

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                                <FormField
                                    id="set-pr-pfx"
                                    name="pr_pfx"
                                    label="PR Prefix"
                                    required
                                    value={data.pr_pfx}
                                    onChange={(e) =>
                                        setData('pr_pfx', e.target.value)
                                    }
                                    error={errors.pr_pfx}
                                />
                                <FormField
                                    id="set-po-pfx"
                                    name="po_pfx"
                                    label="PO Prefix"
                                    required
                                    value={data.po_pfx}
                                    onChange={(e) =>
                                        setData('po_pfx', e.target.value)
                                    }
                                    error={errors.po_pfx}
                                />
                                <FormField
                                    id="set-grn-pfx"
                                    name="grn_pfx"
                                    label="GRN Prefix"
                                    required
                                    value={data.grn_pfx}
                                    onChange={(e) =>
                                        setData('grn_pfx', e.target.value)
                                    }
                                    error={errors.grn_pfx}
                                />
                                <FormField
                                    id="set-tol-pct"
                                    name="tol_pct"
                                    type="text"
                                    inputMode="decimal"
                                    label={t('org_settings.tolerance_pct')}
                                    required
                                    value={data.tol_pct}
                                    onChange={(e) =>
                                        setData('tol_pct', e.target.value)
                                    }
                                    error={errors.tol_pct}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('org_settings.notifications')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <RadioCardGroup
                                legend={t('org_settings.wa_driver')}
                                name="wa_driver"
                                columns={3}
                                value={data.wa_driver}
                                onChange={(val) => setData('wa_driver', val)}
                                options={[
                                    { value: 'log', label: 'Log (Dev)' },
                                    { value: 'fonnte', label: 'Fonnte (ID)' },
                                    {
                                        value: 'meta_cloud',
                                        label: 'Meta Cloud API',
                                    },
                                ]}
                            />

                            <FormField
                                id="set-slack"
                                name="slack_url"
                                type="url"
                                label={t('org_settings.slack_url')}
                                value={data.slack_url}
                                onChange={(e) =>
                                    setData('slack_url', e.target.value)
                                }
                                error={errors.slack_url}
                                placeholder="https://hooks.slack.com/services/..."
                            />
                        </CardContent>
                    </Card>

                    <div className="flex justify-end">
                        <Button
                            type="submit"
                            disabled={processing}
                            className="min-h-11 px-6"
                        >
                            {t('common.save')}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

OrgSettingsEdit.layout = {
    breadcrumbs: [{ title: 'Organization Settings', href: '/org-settings' }],
};
