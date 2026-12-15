import type { ReactNode } from 'react';

type PageHeaderProps = {
    title: string;
    subtitle?: string;
    badges?: ReactNode;
    actions?: ReactNode;
};

export function PageHeader({
    title,
    subtitle,
    badges,
    actions,
}: PageHeaderProps) {
    return (
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end">
            <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                        {title}
                    </h1>
                    {badges}
                </div>
                {subtitle && (
                    <p className="max-w-2xl text-sm text-muted-foreground">
                        {subtitle}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}
