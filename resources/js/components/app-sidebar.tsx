import { Link, router, usePage } from '@inertiajs/react';
import {
    Building2,
    Check,
    ChevronsUpDown,
    GitBranch,
    Globe,
    LayoutGrid,
    Package,
    PlusCircle,
    Store,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useTranslation } from '@/hooks/use-translation';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { tenant, organizations } = usePage().props;
    const { locale, t, switchLocale } = useTranslation();

    const mainNavItems: NavItem[] = [
        {
            title: t('nav.dashboard'),
            href: '/dashboard',
            icon: LayoutGrid,
        },
        {
            title: t('nav.departments'),
            href: '/departments',
            icon: Building2,
        },
        {
            title: t('nav.budgets'),
            href: '/budgets',
            icon: Wallet,
        },
        {
            title: t('nav.vendors'),
            href: '/vendors',
            icon: Store,
        },
        {
            title: t('nav.catalog_items'),
            href: '/catalog-items',
            icon: Package,
        },
        {
            title: t('nav.approval_rules'),
            href: '/approval-rules',
            icon: GitBranch,
        },
    ];

    const handleSwitchOrganization = (organizationUlid: string): void => {
        if (tenant?.ulid === organizationUlid) {
            return;
        }

        router.post('/organizations/switch', {
            organization_ulid: organizationUlid,
        });
    };

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        {organizations && organizations.length > 0 ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <SidebarMenuButton
                                        size="lg"
                                        className="data-[state=open]:bg-sidebar-accent"
                                    >
                                        <AppLogo />
                                        <ChevronsUpDown
                                            className="ml-auto size-4 opacity-60"
                                            aria-hidden="true"
                                        />
                                    </SidebarMenuButton>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="start"
                                    className="w-64"
                                >
                                    <DropdownMenuLabel className="text-xs">
                                        {t('dashboard.switch_org')}
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {organizations.map((org) => (
                                        <DropdownMenuItem
                                            key={org.ulid}
                                            onSelect={() =>
                                                handleSwitchOrganization(
                                                    org.ulid,
                                                )
                                            }
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <div className="flex min-w-0 items-center gap-2">
                                                <Building2
                                                    className="size-4 shrink-0 opacity-70"
                                                    aria-hidden="true"
                                                />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-medium">
                                                        {org.name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground uppercase">
                                                        {org.default_currency}
                                                    </p>
                                                </div>
                                            </div>
                                            {tenant?.ulid === org.ulid && (
                                                <Check
                                                    className="size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </DropdownMenuItem>
                                    ))}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild>
                                        <Link
                                            href="/onboarding/organization"
                                            className="flex items-center gap-2"
                                        >
                                            <PlusCircle
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>{t('onboarding.title')}</span>
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <SidebarMenuButton size="lg" asChild>
                                <Link href="/dashboard" prefetch>
                                    <AppLogo />
                                </Link>
                            </SidebarMenuButton>
                        )}
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <div className="px-2 pb-1">
                    <div className="flex items-center justify-between gap-1 rounded-md border p-1">
                        <span className="flex items-center gap-1.5 px-1.5 text-xs text-muted-foreground">
                            <Globe className="size-3.5" aria-hidden="true" />
                            <span>{t('common.language')}</span>
                        </span>
                        <div
                            className="flex gap-1"
                            role="group"
                            aria-label={t('common.language')}
                        >
                            <Button
                                type="button"
                                size="sm"
                                variant={locale === 'id' ? 'default' : 'ghost'}
                                className="h-6 px-2 text-xs"
                                aria-pressed={locale === 'id'}
                                onClick={() => switchLocale('id')}
                            >
                                ID
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={locale === 'en' ? 'default' : 'ghost'}
                                className="h-6 px-2 text-xs"
                                aria-pressed={locale === 'en'}
                                onClick={() => switchLocale('en')}
                            >
                                EN
                            </Button>
                        </div>
                    </div>
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
