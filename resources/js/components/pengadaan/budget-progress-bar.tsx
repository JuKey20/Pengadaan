import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type BudgetProgressBarProps = {
    allocated: number;
    available: number;
    utilizationPercent: number;
    currency: string;
    label?: string;
};

export function BudgetProgressBar({
    allocated,
    available,
    utilizationPercent,
    currency,
    label,
}: BudgetProgressBarProps) {
    const { t, formatCurrency } = useTranslation();

    const barColor =
        utilizationPercent >= 100
            ? 'bg-destructive'
            : utilizationPercent >= 80
              ? 'bg-amber-500'
              : 'bg-primary';

    return (
        <div className="space-y-1.5 rounded-md border bg-muted/40 p-3">
            <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                    {label ?? t('departments.active_budget')}
                </span>
                <span
                    className={cn(
                        'font-medium tabular-nums',
                        utilizationPercent >= 100 && 'text-destructive',
                    )}
                >
                    {utilizationPercent}%
                </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                    className={cn('h-full transition-all', barColor)}
                    style={{
                        width: `${Math.min(100, Math.max(0, utilizationPercent))}%`,
                    }}
                />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                <span
                    className={cn(
                        available < 0 && 'font-medium text-destructive',
                    )}
                >
                    {t('budgets.available')}:{' '}
                    {formatCurrency(available, currency)}
                </span>
                <span>{formatCurrency(allocated, currency)}</span>
            </div>
        </div>
    );
}
