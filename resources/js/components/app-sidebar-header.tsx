import { Link } from '@inertiajs/react';
import { CircleHelp } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { ThemeToggle } from '@/components/pengadaan/theme-toggle';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useTranslation } from '@/hooks/use-translation';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { t } = useTranslation();

    return (
        <header className="flex h-15 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-background/80 px-4 backdrop-blur-xs transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <div className="flex shrink-0 items-center gap-2">
                <Link
                    href="/guide"
                    prefetch
                    aria-label={t('guide.shortcut_label')}
                    title={t('guide.shortcut_label')}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-[transform,color,background-color,border-color] duration-[160ms] ease-[var(--ease-out)] hover:border-primary/35 hover:text-foreground active:scale-[0.95]"
                >
                    <CircleHelp className="size-4" aria-hidden="true" />
                </Link>
                <ThemeToggle className="size-9 border-border/80" />
            </div>
        </header>
    );
}
