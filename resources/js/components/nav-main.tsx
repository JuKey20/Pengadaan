import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavGroup, NavItem } from '@/types';

type NavMainProps = {
    groups?: NavGroup[];
    items?: NavItem[];
};

export function NavMain({ groups, items }: NavMainProps) {
    const { isCurrentUrl } = useCurrentUrl();

    const resolvedGroups: NavGroup[] =
        groups && groups.length > 0
            ? groups
            : [{ label: 'Workspace', items: items ?? [] }];

    return (
        <>
            {resolvedGroups.map((group) => (
                <SidebarGroup key={group.label} className="px-2 py-1.5">
                    <SidebarGroupLabel className="font-mono text-[10px] font-medium tracking-[0.1em] text-sidebar-foreground/50 uppercase">
                        {group.label}
                    </SidebarGroupLabel>
                    <SidebarMenu>
                        {group.items.map((item) => {
                            const active = isCurrentUrl(item.href);
                            const itemKey =
                                typeof item.href === 'string'
                                    ? item.href
                                    : item.href.url;

                            return (
                                <SidebarMenuItem key={itemKey}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={active}
                                        tooltip={{ children: item.title }}
                                        className="relative transition-[background-color,color] duration-150 ease-[var(--ease-out)] data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-[active=true]:before:absolute data-[active=true]:before:top-1.5 data-[active=true]:before:bottom-1.5 data-[active=true]:before:left-0 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-r-full data-[active=true]:before:bg-sidebar-primary"
                                    >
                                        <Link href={item.href} prefetch>
                                            {item.icon && (
                                                <item.icon
                                                    className={
                                                        active
                                                            ? 'text-sidebar-primary'
                                                            : 'text-sidebar-foreground/70'
                                                    }
                                                />
                                            )}
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                    {item.badge !== undefined && (
                                        <SidebarMenuBadge className="rounded-full bg-sidebar-primary/20 px-1.5 font-mono text-[10px] font-semibold text-sidebar-primary tabular-nums">
                                            {item.badge}
                                        </SidebarMenuBadge>
                                    )}
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
