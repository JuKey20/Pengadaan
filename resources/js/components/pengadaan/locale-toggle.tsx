import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type LocaleToggleProps = {
    compact?: boolean;
    className?: string;
};

export function LocaleToggle({
    compact = false,
    className,
}: LocaleToggleProps) {
    const { locale, t, switchLocale } = useTranslation();

    return (
        <div
            className={cn(
                'flex items-center justify-between gap-1 rounded-lg border border-border bg-card p-0.5',
                !compact && 'p-1',
                className,
            )}
        >
            <span
                className={cn(
                    'items-center gap-1.5 px-1.5 text-xs opacity-80',
                    compact ? 'hidden sm:flex' : 'flex',
                )}
            >
                <Globe className="size-3.5 shrink-0" aria-hidden="true" />
                {!compact && <span>{t('common.language')}</span>}
            </span>
            <div
                className="flex gap-0.5"
                role="group"
                aria-label={t('common.language')}
            >
                <Button
                    type="button"
                    size="sm"
                    variant={locale === 'id' ? 'default' : 'ghost'}
                    className="h-7 px-2 text-xs"
                    aria-pressed={locale === 'id'}
                    onClick={() => switchLocale('id')}
                >
                    ID
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant={locale === 'en' ? 'default' : 'ghost'}
                    className="h-7 px-2 text-xs"
                    aria-pressed={locale === 'en'}
                    onClick={() => switchLocale('en')}
                >
                    EN
                </Button>
            </div>
        </div>
    );
}
