import { usePage } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

export default function AppLogo() {
    const { tenant } = usePage().props;

    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-xs">
                <ShieldCheck className="size-4" aria-hidden="true" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold tracking-tight text-sidebar-foreground">
                    Pengadaan
                </span>
                <span className="truncate text-[11px] text-sidebar-foreground/65">
                    {tenant?.name ?? 'Spend Control'}
                </span>
            </div>
        </>
    );
}
