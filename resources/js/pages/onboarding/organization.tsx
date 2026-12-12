import { Head, useForm } from '@inertiajs/react';
import { Globe, ShieldCheck } from 'lucide-react';
import type { FormEvent } from 'react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';

type OnboardingProps = {
    defaultLocale: 'id' | 'en';
};

export default function OrganizationOnboarding({
    defaultLocale,
}: OnboardingProps) {
    const { locale, t, switchLocale } = useTranslation();
    const orgNameInputRef = useRef<HTMLInputElement>(null);

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        default_currency: defaultLocale === 'id' ? 'IDR' : 'USD',
        default_locale: defaultLocale,
        tax_label: defaultLocale === 'id' ? 'PPN' : 'VAT',
        default_tax_rate: defaultLocale === 'id' ? '11' : '0',
        budget_enforcement_mode: 'warn' as 'warn' | 'block',
    });

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/onboarding/organization', {
            onError: () => {
                orgNameInputRef.current?.focus();
            },
        });
    };

    const currencies = [
        { code: 'IDR', label: 'IDR (Rupiah)' },
        { code: 'USD', label: 'USD (US Dollar)' },
        { code: 'SGD', label: 'SGD (Singapore Dollar)' },
        { code: 'EUR', label: 'EUR (Euro)' },
    ];

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4 sm:p-6">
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

                <div className="flex items-center gap-1 rounded-md border bg-background p-1">
                    <Globe
                        className="ml-1.5 size-3.5 text-muted-foreground"
                        aria-hidden="true"
                    />
                    <Button
                        type="button"
                        size="sm"
                        variant={locale === 'id' ? 'default' : 'ghost'}
                        className="h-7 px-2.5 text-xs"
                        aria-pressed={locale === 'id'}
                        onClick={() => switchLocale('id')}
                    >
                        ID
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={locale === 'en' ? 'default' : 'ghost'}
                        className="h-7 px-2.5 text-xs"
                        aria-pressed={locale === 'en'}
                        onClick={() => switchLocale('en')}
                    >
                        EN
                    </Button>
                </div>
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
                        <div className="space-y-2">
                            <Label htmlFor="org-name">
                                {t('onboarding.org_name')}{' '}
                                <span
                                    aria-hidden="true"
                                    className="text-destructive"
                                >
                                    *
                                </span>
                            </Label>
                            <Input
                                ref={orgNameInputRef}
                                id="org-name"
                                name="name"
                                type="text"
                                autoComplete="organization"
                                enterKeyHint="next"
                                required
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                placeholder={t(
                                    'onboarding.org_name_placeholder',
                                )}
                                aria-invalid={errors.name ? 'true' : 'false'}
                                aria-describedby={
                                    errors.name ? 'org-name-error' : undefined
                                }
                                className="min-h-12 text-base"
                            />
                            {errors.name && (
                                <p
                                    id="org-name-error"
                                    role="alert"
                                    className="text-sm text-destructive"
                                >
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <fieldset className="space-y-2.5">
                            <legend className="text-sm font-medium">
                                {t('onboarding.currency')}
                            </legend>
                            <div className="grid grid-cols-2 gap-2">
                                {currencies.map((currency) => (
                                    <label
                                        key={currency.code}
                                        htmlFor={`currency-${currency.code}`}
                                        className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                    >
                                        <input
                                            id={`currency-${currency.code}`}
                                            type="radio"
                                            name="default_currency"
                                            value={currency.code}
                                            checked={
                                                data.default_currency ===
                                                currency.code
                                            }
                                            onChange={(e) => {
                                                const nextCurrency =
                                                    e.target.value;
                                                setData(
                                                    'default_currency',
                                                    nextCurrency,
                                                );
                                                if (nextCurrency === 'IDR') {
                                                    setData('tax_label', 'PPN');
                                                    setData(
                                                        'default_tax_rate',
                                                        '11',
                                                    );
                                                } else if (
                                                    data.tax_label === 'PPN'
                                                ) {
                                                    setData('tax_label', 'VAT');
                                                }
                                            }}
                                            className="size-4 accent-primary"
                                        />
                                        <span>{currency.label}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <fieldset className="space-y-2.5">
                            <legend className="text-sm font-medium">
                                {t('onboarding.locale')}
                            </legend>
                            <div className="grid grid-cols-2 gap-2">
                                <label
                                    htmlFor="locale-id"
                                    className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                >
                                    <input
                                        id="locale-id"
                                        type="radio"
                                        name="default_locale"
                                        value="id"
                                        checked={data.default_locale === 'id'}
                                        onChange={() =>
                                            setData('default_locale', 'id')
                                        }
                                        className="size-4 accent-primary"
                                    />
                                    <span>Bahasa Indonesia (ID)</span>
                                </label>
                                <label
                                    htmlFor="locale-en"
                                    className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                >
                                    <input
                                        id="locale-en"
                                        type="radio"
                                        name="default_locale"
                                        value="en"
                                        checked={data.default_locale === 'en'}
                                        onChange={() =>
                                            setData('default_locale', 'en')
                                        }
                                        className="size-4 accent-primary"
                                    />
                                    <span>English (EN)</span>
                                </label>
                            </div>
                        </fieldset>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="tax-label">
                                    {t('onboarding.tax_label')}
                                </Label>
                                <Input
                                    id="tax-label"
                                    name="tax_label"
                                    type="text"
                                    required
                                    value={data.tax_label}
                                    onChange={(e) =>
                                        setData('tax_label', e.target.value)
                                    }
                                    aria-invalid={
                                        errors.tax_label ? 'true' : 'false'
                                    }
                                    aria-describedby={
                                        errors.tax_label
                                            ? 'tax-label-error'
                                            : undefined
                                    }
                                    className="min-h-12 text-base"
                                />
                                {errors.tax_label && (
                                    <p
                                        id="tax-label-error"
                                        role="alert"
                                        className="text-sm text-destructive"
                                    >
                                        {errors.tax_label}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="tax-rate">
                                    {t('onboarding.tax_rate')}
                                </Label>
                                <Input
                                    id="tax-rate"
                                    name="default_tax_rate"
                                    type="text"
                                    inputMode="decimal"
                                    required
                                    value={data.default_tax_rate}
                                    onChange={(e) =>
                                        setData(
                                            'default_tax_rate',
                                            e.target.value,
                                        )
                                    }
                                    aria-invalid={
                                        errors.default_tax_rate
                                            ? 'true'
                                            : 'false'
                                    }
                                    aria-describedby={
                                        errors.default_tax_rate
                                            ? 'tax-rate-error'
                                            : undefined
                                    }
                                    className="min-h-12 text-base"
                                />
                                {errors.default_tax_rate && (
                                    <p
                                        id="tax-rate-error"
                                        role="alert"
                                        className="text-sm text-destructive"
                                    >
                                        {errors.default_tax_rate}
                                    </p>
                                )}
                            </div>
                        </div>

                        <fieldset className="space-y-2.5">
                            <legend className="text-sm font-medium">
                                {t('onboarding.budget_mode')}
                            </legend>
                            <div className="space-y-2">
                                <label
                                    htmlFor="budget-warn"
                                    className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                >
                                    <input
                                        id="budget-warn"
                                        type="radio"
                                        name="budget_enforcement_mode"
                                        value="warn"
                                        checked={
                                            data.budget_enforcement_mode ===
                                            'warn'
                                        }
                                        onChange={() =>
                                            setData(
                                                'budget_enforcement_mode',
                                                'warn',
                                            )
                                        }
                                        className="size-4 accent-primary"
                                    />
                                    <span>{t('onboarding.budget_warn')}</span>
                                </label>
                                <label
                                    htmlFor="budget-block"
                                    className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                                >
                                    <input
                                        id="budget-block"
                                        type="radio"
                                        name="budget_enforcement_mode"
                                        value="block"
                                        checked={
                                            data.budget_enforcement_mode ===
                                            'block'
                                        }
                                        onChange={() =>
                                            setData(
                                                'budget_enforcement_mode',
                                                'block',
                                            )
                                        }
                                        className="size-4 accent-primary"
                                    />
                                    <span>{t('onboarding.budget_block')}</span>
                                </label>
                            </div>
                        </fieldset>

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
