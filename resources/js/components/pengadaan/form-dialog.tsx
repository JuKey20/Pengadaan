import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type FormDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    trigger: ReactNode;
    title: string;
    description?: string;
    action: string;
    method?: 'POST' | 'GET';
    onSubmit: (e: FormEvent) => void;
    processing?: boolean;
    submitLabel?: string;
    contentClassName?: string;
    children: ReactNode;
};

export function FormDialog({
    open,
    onOpenChange,
    trigger,
    title,
    description,
    action,
    method = 'POST',
    onSubmit,
    processing = false,
    submitLabel,
    contentClassName,
    children,
}: FormDialogProps) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent
                className={cn('max-h-[90vh] overflow-y-auto', contentClassName)}
            >
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && (
                        <DialogDescription>{description}</DialogDescription>
                    )}
                </DialogHeader>
                <form
                    method={method}
                    action={action}
                    onSubmit={onSubmit}
                    className="space-y-4"
                >
                    {children}
                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {submitLabel ?? t('common.save')}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
