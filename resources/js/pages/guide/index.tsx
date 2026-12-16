import { Head, usePage } from '@inertiajs/react';
import { BookOpen, CheckCircle2, Compass, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { GuideSlideshow } from '@/components/pengadaan/guide/guide-slideshow';
import { PageHeader } from '@/components/pengadaan/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GuideDeckId } from '@/data/user-guide-content';
import {
    getDefaultDeckForRole,
    pickText,
    USER_GUIDE_DECKS,
} from '@/data/user-guide-content';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'pengadaan_user_guide_viewed_v1';

export default function UserGuidePage() {
    const { tenant } = usePage().props;
    const { locale, t } = useTranslation();

    const [activeDeckId, setActiveDeckId] = useState<GuideDeckId>('overview');
    const [viewedSlideIds, setViewedSlideIds] = useState<string[]>([]);
    const [storageHydrated, setStorageHydrated] = useState(false);

    // SSR-safe load from localStorage after mount
    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed: unknown = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setViewedSlideIds(
                        parsed.filter(
                            (item): item is string => typeof item === 'string',
                        ),
                    );
                }
            }
        } catch {
            // Ignore restricted storage errors gracefully
        } finally {
            setStorageHydrated(true);
        }
    }, []);

    // Persist viewed slide IDs after mount
    useEffect(() => {
        if (!storageHydrated) {
            return;
        }
        try {
            window.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(viewedSlideIds),
            );
        } catch {
            // Ignore quota/storage errors
        }
    }, [storageHydrated, viewedSlideIds]);

    const handleSlideViewed = useCallback((slideId: string) => {
        setViewedSlideIds((prev) =>
            prev.includes(slideId) ? prev : [...prev, slideId],
        );
    }, []);

    const handleResetProgress = (): void => {
        const currentFirst = activeDeck.slides[0]?.id;
        setViewedSlideIds(currentFirst ? [currentFirst] : []);
    };

    const userRole = tenant?.role ?? null;
    const recommendedDeckId = getDefaultDeckForRole(userRole);
    const activeDeck =
        USER_GUIDE_DECKS.find((d) => d.id === activeDeckId) ??
        USER_GUIDE_DECKS[0];

    const totalSlidesCount = USER_GUIDE_DECKS.reduce(
        (sum, deck) => sum + deck.slides.length,
        0,
    );
    const viewedCount = viewedSlideIds.length;
    const roleLabel = userRole ? t(`roles.${userRole}`, userRole) : null;

    return (
        <>
            <Head title={t('guide.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('guide.title')}
                    subtitle={t('guide.subtitle')}
                    badges={
                        roleLabel ? (
                            <Badge
                                variant="outline"
                                className="rounded-full capitalize"
                            >
                                {t('guide.your_role_badge')}: {roleLabel}
                            </Badge>
                        ) : undefined
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {userRole && recommendedDeckId !== activeDeckId && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="default"
                                    onClick={() =>
                                        setActiveDeckId(recommendedDeckId)
                                    }
                                    className="min-h-10 cursor-pointer gap-1.5"
                                >
                                    <Compass
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {t('guide.jump_my_role')} ({roleLabel})
                                </Button>
                            )}

                            {viewedCount > 1 && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={handleResetProgress}
                                    className="min-h-10 cursor-pointer gap-1.5"
                                >
                                    <RotateCcw
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    {t('guide.reset_progress')}
                                </Button>
                            )}
                        </div>
                    }
                />

                {/* Role Switcher Tabs + Lightweight Reading Progress Summary */}
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                    <div
                        role="tablist"
                        aria-label={t('guide.title')}
                        className="flex flex-wrap items-center gap-1.5"
                    >
                        {USER_GUIDE_DECKS.map((deck) => {
                            const isActive = deck.id === activeDeck.id;
                            const deckRead = deck.slides.filter((s) =>
                                viewedSlideIds.includes(s.id),
                            ).length;
                            const isComplete = deckRead === deck.slides.length;
                            const isUsersRole =
                                userRole !== null &&
                                deck.id === recommendedDeckId;

                            return (
                                <button
                                    key={deck.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActiveDeckId(deck.id)}
                                    className={cn(
                                        'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97]',
                                        isActive
                                            ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                            : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/50',
                                    )}
                                >
                                    <span>{pickText(deck.label, locale)}</span>
                                    {isUsersRole && !isActive && (
                                        <span
                                            aria-hidden="true"
                                            className="size-1.5 rounded-full bg-primary"
                                        />
                                    )}
                                    <span
                                        className={cn(
                                            'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums',
                                            isActive
                                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                                : isComplete
                                                  ? 'bg-primary/12 text-primary'
                                                  : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {isComplete ? (
                                            <CheckCircle2
                                                className="size-3"
                                                aria-hidden="true"
                                            />
                                        ) : null}
                                        {deckRead}/{deck.slides.length}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                        <BookOpen
                            className="size-3.5 text-primary"
                            aria-hidden="true"
                        />
                        <span>
                            {t('guide.progress_count')
                                .replace(':read', String(viewedCount))
                                .replace(':total', String(totalSlidesCount))}
                        </span>
                    </div>
                </div>

                {/* Interactive Slideshow Stage */}
                <GuideSlideshow
                    deck={activeDeck}
                    onSlideViewed={handleSlideViewed}
                />
            </div>
        </>
    );
}

UserGuidePage.layout = {
    breadcrumbs: [
        {
            title: 'User Guide',
            href: '/guide',
        },
    ],
};
