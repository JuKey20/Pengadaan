import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type StatusBadgeProps = {
    value: string;
    namespace?: 'status' | 'roles' | 'catalog';
};

export function StatusBadge({ value, namespace = 'status' }: StatusBadgeProps) {
    const { t } = useTranslation();

    const isDanger =
        value === 'rejected' ||
        value === 'variance_detected' ||
        value === 'cancelled';

    const isWarning =
        value === 'pending_approval' ||
        value === 'pending' ||
        value === 'scheduled' ||
        value === 'partial_received' ||
        value === 'override_approved';

    const isSuccess =
        value === 'approved' ||
        value === 'matched' ||
        value === 'paid' ||
        value === 'closed' ||
        value === 'received';

    return (
        <Badge
            variant="outline"
            className={cn(
                'gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                isDanger &&
                    'border-destructive/30 bg-destructive/10 text-destructive',
                isWarning &&
                    'border-amber-600/30 bg-amber-500/12 text-amber-800 dark:border-amber-400/30 dark:text-amber-300',
                isSuccess && 'border-primary/30 bg-primary/10 text-primary',
                !isDanger &&
                    !isWarning &&
                    !isSuccess &&
                    'border-border bg-muted/70 text-muted-foreground',
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'size-1.5 rounded-full',
                    isDanger && 'bg-destructive',
                    isWarning && 'bg-amber-600 dark:bg-amber-400',
                    isSuccess && 'bg-primary',
                    !isDanger &&
                        !isWarning &&
                        !isSuccess &&
                        'bg-muted-foreground',
                )}
            />
            {t(`${namespace}.${value}`, value)}
        </Badge>
    );
}
