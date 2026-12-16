import { Link, router, usePage } from '@inertiajs/react';
import { BookOpen, CircleHelp, Compass } from 'lucide-react';
import { useEffect } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { ThemeToggle } from '@/components/pengadaan/theme-toggle';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { resolveTourKeyForPath } from '@/data/product-tour-steps';
import { useTranslation } from '@/hooks/use-translation';
import { destroyActiveTour, startPageTour } from '@/lib/product-tour';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { url } = usePage();
    const { locale, t } = useTranslation();

    const currentTourKey = resolveTourKeyForPath(url);

    useEffect(() => {
        return router.on('before', () => {
            destroyActiveTour();
        });
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || currentTourKey === null) {
            return;
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get('tour') !== '1') {
            return;
        }

        params.delete('tour');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState(window.history.state, '', nextUrl);

        let raf2 = 0;
        const raf1 = window.requestAnimationFrame(() => {
            raf2 = window.requestAnimationFrame(() => {
                void startPageTour(currentTourKey, locale, {
                    next: t('tour.next'),
                    prev: t('tour.prev'),
                    done: t('tour.done'),
                });
            });
        });

        return () => {
            window.cancelAnimationFrame(raf1);
            if (raf2) {
                window.cancelAnimationFrame(raf2);
            }
        };
    }, [currentTourKey, locale, t, url]);

    const handleLaunchCurrentTour = (): void => {
        if (currentTourKey === null) {
            router.visit('/dashboard?tour=1');
            return;
        }

        void startPageTour(currentTourKey, locale, {
            next: t('tour.next'),
            prev: t('tour.prev'),
            done: t('tour.done'),
        });
    };

    return (
        <header className="flex h-15 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-background/80 px-4 backdrop-blur-xs transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <div className="flex shrink-0 items-center gap-2">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            aria-label={t('tour.menu_label')}
                            title={t('tour.menu_label')}
                            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-[transform,color,background-color,border-color] duration-[160ms] ease-[var(--ease-out)] hover:border-primary/35 hover:text-foreground active:scale-[0.95]"
                        >
                            <CircleHelp className="size-4" aria-hidden="true" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60">
                        <DropdownMenuLabel className="text-xs">
                            {t('tour.menu_label')}
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onSelect={handleLaunchCurrentTour}
                            className="cursor-pointer gap-2"
                        >
                            <Compass
                                className="size-4 text-primary"
                                aria-hidden="true"
                            />
                            <span>
                                {currentTourKey !== null
                                    ? t('tour.start_page_tour')
                                    : `${t('tour.start_live_tour')} (${t('nav.dashboard')})`}
                            </span>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link
                                href="/guide"
                                prefetch
                                className="flex cursor-pointer items-center gap-2"
                            >
                                <BookOpen
                                    className="size-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <span>{t('tour.open_full_guide')}</span>
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <ThemeToggle className="size-9 border-border/80" />
            </div>
        </header>
    );
}
