import { Link, router, usePage } from '@inertiajs/react';
import { Lock, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';

const DEMO_ROLES = ['owner', 'finance', 'approver', 'requester'] as const;

export function WorkspaceStatusBanner() {
    const { tenant } = usePage().props;
    const { t } = useTranslation();
    const [switchingRole, setSwitchingRole] = useState<string | null>(null);

    if (!tenant) {
        return null;
    }

    const handleSwitchDemoRole = (role: (typeof DEMO_ROLES)[number]): void => {
        if (tenant.role === role || switchingRole !== null) {
            return;
        }
        setSwitchingRole(role);
        router.post(
            '/demo/switch-role',
            { role },
            {
                onFinish: () => setSwitchingRole(null),
            },
        );
    };

    return (
        <div className="space-y-0">
            {tenant.is_demo && (
                <div className="border-b border-primary/25 bg-primary/8 px-4 py-2.5 text-xs md:px-6">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-2">
                            <Sparkles
                                className="mt-0.5 size-4 shrink-0 text-primary"
                                aria-hidden="true"
                            />
                            <div>
                                <span className="font-semibold text-foreground">
                                    {t('demo.banner_title')}
                                </span>{' '}
                                <span className="text-muted-foreground">
                                    {t('demo.banner_desc')}
                                </span>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {DEMO_ROLES.map((role) => {
                                const isActive = tenant.role === role;

                                return (
                                    <Button
                                        key={role}
                                        type="button"
                                        size="sm"
                                        variant={
                                            isActive ? 'default' : 'outline'
                                        }
                                        disabled={
                                            isActive || switchingRole !== null
                                        }
                                        onClick={() =>
                                            handleSwitchDemoRole(role)
                                        }
                                        className="min-h-9 cursor-pointer px-2.5 text-xs"
                                    >
                                        {t(`roles.${role}`, role)}
                                    </Button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {tenant.is_read_only && (
                <div
                    role="alert"
                    className="border-b border-destructive/30 bg-destructive/10 px-4 py-3 text-xs md:px-6"
                >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-2">
                            <Lock
                                className="mt-0.5 size-4 shrink-0 text-destructive"
                                aria-hidden="true"
                            />
                            <div>
                                <p className="font-semibold text-destructive">
                                    {t('billing.read_only_banner_title')}
                                </p>
                                <p className="text-muted-foreground">
                                    {t('billing.read_only_banner_desc')}
                                </p>
                            </div>
                        </div>
                        {tenant.permissions.can_manage_organization && (
                            <Button
                                size="sm"
                                asChild
                                className="min-h-10 shrink-0 cursor-pointer"
                            >
                                <Link href="/billing">
                                    {t('billing.upgrade_now')}
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
