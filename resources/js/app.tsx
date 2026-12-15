import { createInertiaApp } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { lazy, Suspense } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import type AppLayoutComponent from '@/layouts/app-layout';
import type AuthLayoutComponent from '@/layouts/auth-layout';
import type SettingsLayoutComponent from '@/layouts/settings/layout';

const AppLayout = lazy(() => import('@/layouts/app-layout'));
const AuthLayout = lazy(() => import('@/layouts/auth-layout'));
const SettingsLayout = lazy(() => import('@/layouts/settings/layout'));

function LayoutFallback() {
    return (
        <div aria-busy="true" className="min-h-screen w-full bg-background" />
    );
}

function LazyAppLayout(props: ComponentProps<typeof AppLayoutComponent>) {
    return (
        <Suspense fallback={<LayoutFallback />}>
            <AppLayout {...props} />
        </Suspense>
    );
}

function LazyAuthLayout(props: ComponentProps<typeof AuthLayoutComponent>) {
    return (
        <Suspense fallback={<LayoutFallback />}>
            <AuthLayout {...props} />
        </Suspense>
    );
}

function LazySettingsLayout(
    props: ComponentProps<typeof SettingsLayoutComponent>,
) {
    return (
        <Suspense fallback={<LayoutFallback />}>
            <SettingsLayout {...props} />
        </Suspense>
    );
}

const appName = import.meta.env.VITE_APP_NAME || 'Pengadaan';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name.startsWith('onboarding/'):
            case name.startsWith('public/'):
                return null;
            case name.startsWith('auth/'):
                return LazyAuthLayout;
            case name.startsWith('settings/'):
                return [LazyAppLayout, LazySettingsLayout];
            default:
                return LazyAppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#059669',
    },
});

initializeTheme();
