import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    Compass,
    Info,
    Lock,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GuideFlowDiagram } from '@/components/pengadaan/guide/guide-flow-diagram';
import { GuideUiMockup } from '@/components/pengadaan/guide/guide-ui-mockup';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GuideDeck, GuidePermissionKey } from '@/data/user-guide-content';
import { pickText } from '@/data/user-guide-content';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type GuideSlideshowProps = {
    deck: GuideDeck;
    onSlideViewed: (slideId: string) => void;
};

export function GuideSlideshow({ deck, onSlideViewed }: GuideSlideshowProps) {
    const { tenant } = usePage().props;
    const { locale, t } = useTranslation();

    const trackRef = useRef<HTMLDivElement | null>(null);
    const prevButtonRef = useRef<HTMLButtonElement | null>(null);
    const nextButtonRef = useRef<HTMLButtonElement | null>(null);
    const pendingTargetRef = useRef<number | null>(null);
    const settledIndexRef = useRef<number>(0);
    const scrollFallbackTimerRef = useRef<number | null>(null);
    const rafIdRef = useRef<number | null>(null);

    const [activeIndex, setActiveIndex] = useState<number>(0);
    const [announcement, setAnnouncement] = useState<string>('');

    const totalSlides = deck.slides.length;

    const canAccessPermission = (permission?: GuidePermissionKey): boolean => {
        if (!permission) {
            return true;
        }
        return Boolean(tenant?.permissions?.[permission]);
    };

    const getNearestSlideIndex = useCallback((): number => {
        const track = trackRef.current;
        if (!track || track.clientWidth === 0) {
            return 0;
        }
        const raw = Math.round(track.scrollLeft / track.clientWidth);
        return Math.max(0, Math.min(totalSlides - 1, raw));
    }, [totalSlides]);

    const scrollToSlide = useCallback(
        (targetIndex: number) => {
            const clamped = Math.max(0, Math.min(totalSlides - 1, targetIndex));
            const track = trackRef.current;
            if (!track) {
                return;
            }

            pendingTargetRef.current = clamped;
            setActiveIndex(clamped);

            const slideEl = track.children.item(clamped) as HTMLElement | null;
            if (slideEl) {
                track.scrollTo({
                    left: slideEl.offsetLeft,
                });
            }
        },
        [totalSlides],
    );

    const handleSettled = useCallback(() => {
        const settled = getNearestSlideIndex();
        pendingTargetRef.current = null;
        setActiveIndex(settled);

        if (settled !== settledIndexRef.current) {
            settledIndexRef.current = settled;
            setAnnouncement(
                t('guide.slide_position')
                    .replace(':current', String(settled + 1))
                    .replace(':total', String(totalSlides)),
            );
        }

        const slide = deck.slides[settled];
        if (slide) {
            onSlideViewed(slide.id);
        }
    }, [deck.slides, getNearestSlideIndex, onSlideViewed, t, totalSlides]);

    // Reset carousel scroll cleanly when switching deck tabs
    useEffect(() => {
        const track = trackRef.current;
        pendingTargetRef.current = null;
        settledIndexRef.current = 0;
        setActiveIndex(0);
        setAnnouncement('');

        if (track) {
            track.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
        }

        const firstSlide = deck.slides[0];
        if (firstSlide) {
            onSlideViewed(firstSlide.id);
        }
    }, [deck.id, deck.slides, onSlideViewed]);

    // Sync active marker via rAF-throttled scroll + scrollend (with debounced fallback)
    useEffect(() => {
        const track = trackRef.current;
        if (!track) {
            return;
        }

        const supportsScrollEnd = 'onscrollend' in window;

        const onScroll = () => {
            if (
                pendingTargetRef.current === null &&
                rafIdRef.current === null
            ) {
                rafIdRef.current = window.requestAnimationFrame(() => {
                    rafIdRef.current = null;
                    const nearest = getNearestSlideIndex();
                    setActiveIndex((prev) =>
                        prev === nearest ? prev : nearest,
                    );
                });
            }

            if (!supportsScrollEnd) {
                if (scrollFallbackTimerRef.current !== null) {
                    window.clearTimeout(scrollFallbackTimerRef.current);
                }
                scrollFallbackTimerRef.current = window.setTimeout(() => {
                    handleSettled();
                }, 140);
            }
        };

        const onScrollEnd = () => {
            handleSettled();
        };

        track.addEventListener('scroll', onScroll, { passive: true });
        if (supportsScrollEnd) {
            track.addEventListener('scrollend', onScrollEnd);
        }

        return () => {
            track.removeEventListener('scroll', onScroll);
            if (supportsScrollEnd) {
                track.removeEventListener('scrollend', onScrollEnd);
            }
            if (rafIdRef.current !== null) {
                window.cancelAnimationFrame(rafIdRef.current);
            }
            if (scrollFallbackTimerRef.current !== null) {
                window.clearTimeout(scrollFallbackTimerRef.current);
            }
        };
    }, [getNearestSlideIndex, handleSettled]);

    // Global keyboard ArrowLeft / ArrowRight navigation (never intercept inputs/controls)
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.altKey || event.ctrlKey || event.metaKey) {
                return;
            }
            const target = event.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.tagName === 'SELECT' ||
                    target.isContentEditable)
            ) {
                return;
            }

            if (event.key === 'ArrowRight') {
                const base = pendingTargetRef.current ?? activeIndex;
                if (base < totalSlides - 1) {
                    event.preventDefault();
                    scrollToSlide(base + 1);
                }
            } else if (event.key === 'ArrowLeft') {
                const base = pendingTargetRef.current ?? activeIndex;
                if (base > 0) {
                    event.preventDefault();
                    scrollToSlide(base - 1);
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeIndex, scrollToSlide, totalSlides]);

    const handlePrevious = (): void => {
        const base = pendingTargetRef.current ?? activeIndex;
        const target = Math.max(0, base - 1);
        if (target === 0 && document.activeElement === prevButtonRef.current) {
            nextButtonRef.current?.focus();
        }
        scrollToSlide(target);
    };

    const handleNext = (): void => {
        const base = pendingTargetRef.current ?? activeIndex;
        const target = Math.min(totalSlides - 1, base + 1);
        if (
            target === totalSlides - 1 &&
            document.activeElement === nextButtonRef.current
        ) {
            prevButtonRef.current?.focus();
        }
        scrollToSlide(target);
    };

    const progressPct = Math.round(((activeIndex + 1) / totalSlides) * 100);

    return (
        <section
            aria-roledescription="carousel"
            aria-label={pickText(deck.label, locale)}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-card"
        >
            {/* Top Progress Strip & Navigation Bar */}
            <div className="border-b border-border bg-muted/35">
                <div className="h-1 w-full bg-border/60">
                    <div
                        className="h-full bg-primary transition-[width] duration-300 ease-[var(--ease-out)]"
                        style={{ width: `${progressPct}%` }}
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="space-y-0.5">
                        <p className="font-mono text-[11px] font-medium tracking-[0.06em] text-primary uppercase tabular-nums">
                            {t('guide.slide_position')
                                .replace(':current', String(activeIndex + 1))
                                .replace(':total', String(totalSlides))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {pickText(deck.subtitle, locale)}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            ref={prevButtonRef}
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={activeIndex === 0}
                            onClick={handlePrevious}
                            aria-label={t('guide.previous_slide')}
                            className="min-h-10 cursor-pointer gap-1.5"
                        >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            <span className="hidden sm:inline">
                                {t('guide.previous_slide')}
                            </span>
                        </Button>
                        <Button
                            ref={nextButtonRef}
                            type="button"
                            size="sm"
                            variant="default"
                            disabled={activeIndex === totalSlides - 1}
                            onClick={handleNext}
                            aria-label={t('guide.next_slide')}
                            className="min-h-10 cursor-pointer gap-1.5"
                        >
                            <span className="hidden sm:inline">
                                {t('guide.next_slide')}
                            </span>
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Native Horizontal Scroll-Snap Track (1:1 Swipe Gesture Support) */}
            <div
                ref={trackRef}
                role="group"
                aria-label="Slides"
                className="guide-carousel-track"
            >
                {deck.slides.map((slide, index) => {
                    const allowed = canAccessPermission(
                        slide.requiredPermission,
                    );

                    return (
                        <article
                            key={slide.id}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={t('guide.slide_position')
                                .replace(':current', String(index + 1))
                                .replace(':total', String(totalSlides))}
                            className="w-full shrink-0 basis-full snap-center p-4 sm:p-6"
                        >
                            <div className="space-y-5">
                                {/* 1. Step Header & Role Badge */}
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-primary uppercase">
                                                {pickText(
                                                    slide.stepLabel,
                                                    locale,
                                                )}
                                            </span>
                                            <Badge
                                                variant="secondary"
                                                className="rounded-full text-[11px] font-medium"
                                            >
                                                {pickText(
                                                    slide.roleBadge,
                                                    locale,
                                                )}
                                            </Badge>
                                        </div>

                                        <h2 className="font-display text-2xl leading-snug font-medium tracking-[-0.015em] text-foreground sm:text-[1.75rem]">
                                            {pickText(slide.title, locale)}
                                        </h2>

                                        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                                            {pickText(slide.summary, locale)}
                                        </p>
                                    </div>

                                    {slide.actionHref && slide.actionLabel && (
                                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                                            {allowed ? (
                                                <>
                                                    {slide.tourHref && (
                                                        <Button
                                                            variant="default"
                                                            size="sm"
                                                            asChild
                                                            className="min-h-10 cursor-pointer gap-1.5"
                                                        >
                                                            <Link
                                                                href={
                                                                    slide.tourHref
                                                                }
                                                            >
                                                                <Compass
                                                                    className="size-3.5"
                                                                    aria-hidden="true"
                                                                />
                                                                {t(
                                                                    'tour.start_live_tour',
                                                                )}
                                                            </Link>
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                        className="min-h-10 cursor-pointer gap-1.5"
                                                    >
                                                        <Link
                                                            href={
                                                                slide.actionHref
                                                            }
                                                        >
                                                            {pickText(
                                                                slide.actionLabel,
                                                                locale,
                                                            )}
                                                            <ArrowUpRight
                                                                className="size-3.5"
                                                                aria-hidden="true"
                                                            />
                                                        </Link>
                                                    </Button>
                                                </>
                                            ) : (
                                                <span className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 text-xs text-muted-foreground">
                                                    <Lock
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    {t(
                                                        'guide.permission_restricted',
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 2. Visual Flow Diagram OR Interactive Hotspot UI Mockup */}
                                {slide.mockupKey === 'flow' &&
                                slide.flowSteps ? (
                                    <GuideFlowDiagram
                                        steps={slide.flowSteps}
                                        onSelectSlide={scrollToSlide}
                                    />
                                ) : (
                                    <GuideUiMockup
                                        mockupKey={slide.mockupKey}
                                        hotspots={slide.hotspots}
                                    />
                                )}

                                {/* 3. Scannable Callout Note */}
                                <div
                                    className={cn(
                                        'flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed',
                                        slide.callout.tone === 'warning' &&
                                            'border-amber-600/30 bg-amber-500/10 text-amber-950 dark:border-amber-400/30 dark:text-amber-100',
                                        slide.callout.tone === 'success' &&
                                            'border-primary/30 bg-primary/8 text-foreground',
                                        slide.callout.tone === 'info' &&
                                            'border-border bg-muted/45 text-foreground',
                                    )}
                                >
                                    {slide.callout.tone === 'warning' ? (
                                        <AlertTriangle
                                            className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400"
                                            aria-hidden="true"
                                        />
                                    ) : slide.callout.tone === 'success' ? (
                                        <CheckCircle2
                                            className="mt-0.5 size-4 shrink-0 text-primary"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Info
                                            className="mt-0.5 size-4 shrink-0 text-primary"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <div className="space-y-0.5">
                                        <p className="font-semibold">
                                            {pickText(
                                                slide.callout.title,
                                                locale,
                                            )}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {pickText(
                                                slide.callout.body,
                                                locale,
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>

            {/* Polite Screen-Reader Live Announcement */}
            <p className="sr-only" role="status" aria-live="polite">
                {announcement}
            </p>

            {/* Bottom Step Dots (WCAG 2.5.8 >= 24px target + WCAG 1.4.1 width + color) */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-muted/25 px-4 py-3 sm:flex-row sm:px-6">
                <nav
                    aria-label="Slide markers"
                    className="flex flex-wrap items-center justify-center gap-1"
                >
                    {deck.slides.map((slide, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={slide.id}
                                type="button"
                                aria-current={isActive ? 'true' : undefined}
                                aria-label={t('guide.goto_slide').replace(
                                    ':number',
                                    String(idx + 1),
                                )}
                                onClick={() => scrollToSlide(idx)}
                                className="flex size-7 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                            >
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'h-2 rounded-full transition-[width,background-color] duration-200 ease-[var(--ease-in-out)]',
                                        isActive
                                            ? 'w-5 bg-primary'
                                            : 'w-2 bg-border hover:bg-muted-foreground/60',
                                    )}
                                />
                            </button>
                        );
                    })}
                </nav>

                <p className="text-center text-[11px] text-muted-foreground sm:text-right">
                    {t('guide.keyboard_hint')}
                </p>
            </div>
        </section>
    );
}
