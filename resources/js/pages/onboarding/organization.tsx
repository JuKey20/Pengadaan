import { Head, useForm } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import type { FormEvent } from 'react';
import { FormField } from '@/components/pengadaan/form-field';
import { LocaleToggle } from '@/components/pengadaan/locale-toggle';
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

type OnboardingProps = {
    defaultLocale: 'id' | 'en';
};

export default function OrganizationOnboarding({
    defaultLocale,
}: OnboardingProps) {
    const { t } = useTranslation();

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        default_currency: (defaultLocale === 'id' ? 'IDR' : 'USD') as
            | 'IDR'
            | 'USD'
            | 'SGD'
            | 'EUR',
        default_locale: defaultLocale,
        tax_label: defaultLocale === 'id' ? 'PPN' : 'VAT',
        default_tax_rate: defaultLocale === 'id' ? '11' : '0',
        budget_enforcement_mode: 'warn' as 'warn' | 'block',
    });

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/onboarding/organization');
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 sm:p-6">
            <Head title={t('onboarding.title')} />

            <div className="mb-4 flex w-full max-w-xl items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <ShieldCheck className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold">Pengadaan</p>
                        <p className="text-xs text-muted-foreground">
                            {t('tagline')}
                        </p>
                    </div>
                </div>

                <LocaleToggle compact className="bg-card" />
            </div>

            <Card className="w-full max-w-xl shadow-sm">
                <CardHeader>
                    <CardTitle id="onboarding-heading" className="text-xl">
                        {t('onboarding.title')}
                    </CardTitle>
                    <CardDescription>
                        {t('onboarding.subtitle')}
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    <form
                        method="POST"
                        action="/onboarding/organization"
                        aria-labelledby="onboarding-heading"
                        onSubmit={handleSubmit}
                        className="space-y-6"
                    >
                        <FormField
                            id="org-name"
                            name="name"
                            type="text"
                            autoComplete="organization"
                            enterKeyHint="next"
                            label={t('onboarding.org_name')}
                            required
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder={t('onboarding.org_name_placeholder')}
                            error={errors.name}
                        />

                        <RadioCardGroup
                            legend={t('onboarding.currency')}
                            name="default_currency"
                            value={data.default_currency}
                            onChange={(nextCurrency) => {
                                setData('default_currency', nextCurrency);
                                if (nextCurrency === 'IDR') {
                                    setData('tax_label', 'PPN');
                                    setData('default_tax_rate', '11');
                                } else if (data.tax_label === 'PPN') {
                                    setData('tax_label', 'VAT');
                                }
                            }}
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

                        <RadioCardGroup
                            legend={t('onboarding.locale')}
                            name="default_locale"
                            value={data.default_locale}
                            onChange={(val) => setData('default_locale', val)}
                            options={[
                                { value: 'id', label: 'Bahasa Indonesia (ID)' },
                                { value: 'en', label: 'English (EN)' },
                            ]}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <FormField
                                id="tax-label"
                                name="tax_label"
                                label={t('onboarding.tax_label')}
                                required
                                value={data.tax_label}
                                onChange={(e) =>
                                    setData('tax_label', e.target.value)
                                }
                                error={errors.tax_label}
                            />
                            <FormField
                                id="tax-rate"
                                name="default_tax_rate"
                                type="text"
                                inputMode="decimal"
                                label={t('onboarding.tax_rate')}
                                required
                                value={data.default_tax_rate}
                                onChange={(e) =>
                                    setData('default_tax_rate', e.target.value)
                                }
                                error={errors.default_tax_rate}
                            />
                        </div>

                        <RadioCardGroup
                            legend={t('onboarding.budget_mode')}
                            name="budget_enforcement_mode"
                            columns={1}
                            value={data.budget_enforcement_mode}
                            onChange={(val) =>
                                setData('budget_enforcement_mode', val)
                            }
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

                        <Button
                            type="submit"
                            disabled={processing}
                            className="min-h-12 w-full text-base"
                        >
                            {t('onboarding.submit')}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
