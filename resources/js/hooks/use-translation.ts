import { router, usePage } from '@inertiajs/react';

export function useTranslation() {
    const { locale, translations } = usePage().props;

    const t = (key: string, fallback?: string): string => {
        const parts = key.split('.');
        let current: unknown = translations;

        for (const part of parts) {
            if (
                current &&
                typeof current === 'object' &&
                part in (current as Record<string, unknown>)
            ) {
                current = (current as Record<string, unknown>)[part];
            } else {
                return fallback ?? key;
            }
        }

        return typeof current === 'string' ? current : (fallback ?? key);
    };

    const switchLocale = (nextLocale: 'id' | 'en'): void => {
        if (nextLocale === locale) {
            return;
        }

        router.post(
            '/locale',
            { locale: nextLocale },
            {
                preserveScroll: true,
                preserveState: false,
            },
        );
    };

    const formatCurrency = (amount: number, currency = 'IDR'): string => {
        const intlLocale = locale === 'id' ? 'id-ID' : 'en-US';

        return new Intl.NumberFormat(intlLocale, {
            style: 'currency',
            currency,
            maximumFractionDigits: currency === 'IDR' ? 0 : 2,
        }).format(amount);
    };

    return {
        locale,
        t,
        switchLocale,
        formatCurrency,
    };
}
