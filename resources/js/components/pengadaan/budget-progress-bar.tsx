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
        <div className="space-y-2 rounded-lg border border-border bg-muted/45 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-foreground">
                    {label ?? t('departments.active_budget')}
                </span>
                <span
                    className={cn(
                        'shrink-0 font-mono text-xs font-semibold tabular-nums',
                        utilizationPercent >= 100
                            ? 'text-destructive'
                            : utilizationPercent >= 80
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-primary',
                    )}
                >
                    {utilizationPercent}%
                </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-border/80">
                <div
                    className={cn(
                        'h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)]',
                        barColor,
                    )}
                    style={{
                        width: `${Math.min(100, Math.max(0, utilizationPercent))}%`,
                    }}
                />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                <span
                    className={cn(
                        available < 0 && 'font-medium text-destructive',
                    )}
                >
                    {t('budgets.available')}:{' '}
                    <strong className="font-medium text-foreground">
                        {formatCurrency(available, currency)}
                    </strong>
                </span>
                <span className="text-[11px]">
                    {formatCurrency(allocated, currency)}
                </span>
            </div>
        </div>
    );
}
