import { usePage } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

export default function AppLogo() {
    const { tenant } = usePage().props;

    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                <ShieldCheck className="size-4" aria-hidden="true" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Pengadaan</span>
                <span className="truncate text-xs text-muted-foreground">
                    {tenant?.name ?? 'Spend Control'}
                </span>
            </div>
        </>
    );
}
