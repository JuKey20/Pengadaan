import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';

type StatusBadgeProps = {
    value: string;
    namespace?: 'status' | 'roles' | 'catalog';
};

export function StatusBadge({ value, namespace = 'status' }: StatusBadgeProps) {
    const { t } = useTranslation();

    const variant =
        value === 'rejected' ||
        value === 'variance_detected' ||
        value === 'cancelled'
            ? 'destructive'
            : value === 'pending_approval' ||
                value === 'pending' ||
                value === 'service'
              ? 'secondary'
              : value === 'approved' || value === 'matched' || value === 'paid'
                ? 'default'
                : 'outline';

    return <Badge variant={variant}>{t(`${namespace}.${value}`, value)}</Badge>;
}
