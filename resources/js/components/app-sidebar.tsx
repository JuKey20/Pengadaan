import { Link, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    Building2,
    Check,
    CheckSquare,
    ChevronsUpDown,
    CreditCard,
    FileCheck2,
    FileSpreadsheet,
    FileText,
    GitBranch,
    LayoutGrid,
    Package,
    PackageCheck,
    PlusCircle,
    ReceiptText,
    Settings2,
    ShieldCheck,
    Store,
    Users,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { LocaleToggle } from '@/components/pengadaan/locale-toggle';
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
import type { NavGroup, NavItem } from '@/types';

export function AppSidebar() {
    const { tenant, organizations } = usePage().props;
    const { t } = useTranslation();

    const pendingApprovals = tenant?.pending_approvals_count ?? 0;

    const financeItems: NavItem[] = [
        {
            title: t('nav.goods_receipts'),
            href: '/goods-receipts',
            icon: PackageCheck,
        },
        {
            title: t('nav.vendor_invoices'),
            href: '/invoices',
            icon: FileCheck2,
        },
        ...(tenant?.permissions.can_manage_finance
            ? [
                  {
                      title: t('nav.accounting_export'),
                      href: '/reports/export',
                      icon: FileSpreadsheet,
                  },
              ]
            : []),
    ];

    const orgItems: NavItem[] = [
        { title: t('nav.team'), href: '/team', icon: Users },
        ...(tenant?.permissions.can_manage_organization
            ? [
                  {
                      title: t('nav.audit_logs'),
                      href: '/audit-logs',
                      icon: ShieldCheck,
                  },
                  {
                      title: t('nav.billing'),
                      href: '/billing',
                      icon: CreditCard,
                  },
                  {
                      title: t('nav.org_settings'),
                      href: '/org-settings',
                      icon: Settings2,
                  },
              ]
            : []),
        {
            title: t('nav.user_guide'),
            href: '/guide',
            icon: BookOpen,
        },
    ];

    const navGroups: NavGroup[] = [
        {
            label: t('nav.group_procurement'),
            items: [
                {
                    title: t('nav.dashboard'),
                    href: '/dashboard',
                    icon: LayoutGrid,
                },
                {
                    title: t('nav.purchase_requests'),
                    href: '/purchase-requests',
                    icon: FileText,
                },
                {
                    title: t('nav.approvals'),
                    href: '/approvals',
                    icon: CheckSquare,
                    badge: pendingApprovals > 0 ? pendingApprovals : undefined,
                },
                {
                    title: t('nav.purchase_orders'),
                    href: '/purchase-orders',
                    icon: ReceiptText,
                },
            ],
        },
        {
            label: t('nav.group_finance'),
            items: financeItems,
        },
        {
            label: t('nav.group_master'),
            items: [
                {
                    title: t('nav.departments'),
                    href: '/departments',
                    icon: Building2,
                },
                { title: t('nav.budgets'), href: '/budgets', icon: Wallet },
                { title: t('nav.vendors'), href: '/vendors', icon: Store },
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
            ],
        },
        {
            label: t('nav.group_org'),
            items: orgItems,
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
            <SidebarHeader className="border-b border-sidebar-border/70 pb-2">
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
                                            className="ml-auto size-4 text-sidebar-foreground/60"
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
                                                    <p className="font-mono text-[11px] text-muted-foreground uppercase">
                                                        {org.default_currency}
                                                    </p>
                                                </div>
                                            </div>
                                            {tenant?.ulid === org.ulid && (
                                                <Check
                                                    className="size-4 shrink-0 text-primary"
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

            <SidebarContent
                data-tour="sidebar-nav-groups"
                className="gap-1 py-2"
            >
                <NavMain groups={navGroups} />
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border/70 pt-2">
                <div className="px-2 pb-1 group-data-[collapsible=icon]:hidden">
                    <LocaleToggle className="w-full justify-between border-sidebar-border bg-sidebar-accent/40 text-sidebar-foreground hover:bg-sidebar-accent" />
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
