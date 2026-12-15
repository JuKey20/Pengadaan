import type { ResolvedComponent } from '@inertiajs/react';
import { createInertiaApp } from '@inertiajs/react';
import type { ComponentType } from 'react';
import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { AppErrorBoundary } from '@/components/pengadaan/app-error-boundary';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';

type LayoutComponent = ComponentType<Record<string, unknown>>;

const pages = import.meta.glob<{ default: ResolvedComponent }>(
    './pages/**/*.tsx',
);

let cachedAppLayout: LayoutComponent | null = null;
let cachedAuthLayout: LayoutComponent | null = null;
let cachedSettingsLayout: LayoutComponent | null = null;

async function loadAppLayout(): Promise<LayoutComponent> {
    if (cachedAppLayout === null) {
        const mod = await import('@/layouts/app-layout');
        cachedAppLayout = mod.default as unknown as LayoutComponent;
    }

    return cachedAppLayout;
}

async function loadAuthLayout(): Promise<LayoutComponent> {
    if (cachedAuthLayout === null) {
        const mod = await import('@/layouts/auth-layout');
        cachedAuthLayout = mod.default as unknown as LayoutComponent;
    }

    return cachedAuthLayout;
}

async function loadSettingsLayout(): Promise<LayoutComponent> {
    if (cachedSettingsLayout === null) {
        const mod = await import('@/layouts/settings/layout');
        cachedSettingsLayout = mod.default as unknown as LayoutComponent;
    }

    return cachedSettingsLayout;
}

function isPublicPage(name: string): boolean {
    return (
        name === 'welcome' ||
        name.startsWith('onboarding/') ||
        name.startsWith('public/')
    );
}

const ROOT_REGISTRY_KEY = Symbol.for('pengadaan.react.roots');

function getRootRegistry(): WeakMap<HTMLElement, Root> {
    const scope = globalThis as Record<symbol, WeakMap<HTMLElement, Root>>;

    if (!scope[ROOT_REGISTRY_KEY]) {
        scope[ROOT_REGISTRY_KEY] = new WeakMap<HTMLElement, Root>();
    }

    return scope[ROOT_REGISTRY_KEY];
}

const appName = import.meta.env.VITE_APP_NAME || 'Pengadaan';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: async (name) => {
        const pageLoader = pages[`./pages/${name}.tsx`];
        if (!pageLoader) {
            throw new Error(`Page not found: ${name}`);
        }

        if (isPublicPage(name)) {
            const pageModule = await pageLoader();
            return pageModule.default;
        }

        if (name.startsWith('auth/')) {
            const [pageModule] = await Promise.all([
                pageLoader(),
                loadAuthLayout(),
            ]);
            return pageModule.default;
        }

        if (name.startsWith('settings/')) {
            const [pageModule] = await Promise.all([
                pageLoader(),
                loadAppLayout(),
                loadSettingsLayout(),
            ]);
            return pageModule.default;
        }

        const [pageModule] = await Promise.all([pageLoader(), loadAppLayout()]);
        return pageModule.default;
    },
    layout: (name) => {
        if (isPublicPage(name)) {
            return null;
        }

        if (name.startsWith('auth/')) {
            return cachedAuthLayout;
        }

        if (name.startsWith('settings/')) {
            if (cachedAppLayout && cachedSettingsLayout) {
                return [cachedAppLayout, cachedSettingsLayout];
            }
            return cachedAppLayout;
        }

        return cachedAppLayout;
    },
    setup({ el, App, props }) {
        const appTree = (
            <StrictMode>
                <AppErrorBoundary>
                    <TooltipProvider delayDuration={0}>
                        <App {...props} />
                        <Toaster />
                    </TooltipProvider>
                </AppErrorBoundary>
            </StrictMode>
        );

        if (el === null) {
            return appTree;
        }

        const roots = getRootRegistry();
        const existingRoot = roots.get(el);
        if (existingRoot) {
            existingRoot.render(appTree);
            return;
        }

        if (el.hasAttribute('data-server-rendered')) {
            const root = hydrateRoot(el, appTree);
            roots.set(el, root);
            return;
        }

        const root = createRoot(el);
        roots.set(el, root);
        root.render(appTree);
    },
    progress: {
        color: '#059669',
    },
});

if (typeof window !== 'undefined') {
    initializeTheme();
}
