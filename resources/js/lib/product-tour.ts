import type { DriveStep, Driver } from 'driver.js';
import type { TourKey } from '@/data/product-tour-steps';
import { PRODUCT_TOUR_STEPS } from '@/data/product-tour-steps';
import { pickText } from '@/data/user-guide-content';

let activeDriver: Driver | null = null;

function isElementVisible(selector: string): boolean {
    if (typeof document === 'undefined') {
        return false;
    }

    const el = document.querySelector(selector);
    if (!el) {
        return false;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
        return false;
    }

    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
}

export function destroyActiveTour(): void {
    if (activeDriver) {
        activeDriver.destroy();
        activeDriver = null;
    }
}

export type TourLabels = {
    next: string;
    prev: string;
    done: string;
};

export async function startPageTour(
    tourKey: TourKey,
    locale: string,
    labels: TourLabels,
): Promise<boolean> {
    if (typeof window === 'undefined') {
        return false;
    }

    destroyActiveTour();

    const stepConfigs = PRODUCT_TOUR_STEPS[tourKey] ?? [];
    const visibleSteps: DriveStep[] = stepConfigs
        .filter((step) => isElementVisible(step.selector))
        .map((step) => ({
            element: step.selector,
            popover: {
                title: pickText(step.title, locale),
                description: pickText(step.description, locale),
                side: step.side ?? 'bottom',
                align: step.align ?? 'start',
            },
        }));

    if (visibleSteps.length === 0) {
        return false;
    }

    const [{ driver }] = await Promise.all([
        import('driver.js'),
        import('driver.js/dist/driver.css'),
    ]);

    const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
    ).matches;

    const instance = driver({
        showProgress: true,
        allowClose: true,
        animate: !prefersReducedMotion,
        stagePadding: 6,
        stageRadius: 10,
        popoverOffset: 12,
        popoverClass: 'pengadaan-driver-popover',
        nextBtnText: labels.next,
        prevBtnText: labels.prev,
        doneBtnText: labels.done,
        steps: visibleSteps,
        onDestroyed: () => {
            if (activeDriver === instance) {
                activeDriver = null;
            }
        },
    });

    activeDriver = instance;
    instance.drive();

    return true;
}
