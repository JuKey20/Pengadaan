import { Head, useForm, usePage } from '@inertiajs/react';
import { Mail, Plus, Users } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { RadioCardGroup } from '@/components/pengadaan/radio-card-group';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type MemberRow = {
    id: number;
    user_id: number;
    name: string;
    email: string;
    role: string;
    department: { id: number; code: string; name: string } | null;
    wa_phone: string | null;
    is_active: boolean;
};

type InviteRow = {
    id: number;
    email: string;
    role: string;
    department: string | null;
    inviter: string | null;
    expires_at: string;
    is_expired: boolean;
};

type DeptOption = {
    id: number;
    code: string;
    name: string;
};

type TeamPageProps = {
    members: MemberRow[];
    invites: InviteRow[];
    departments: DeptOption[];
};

export default function TeamIndex({
    members,
    invites,
    departments,
}: TeamPageProps) {
    const { tenant } = usePage().props;
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    const canManage = tenant?.permissions.can_manage_organization ?? false;

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        role: 'requester' as 'admin' | 'finance' | 'approver' | 'requester',
        department_id: departments[0]?.id ? String(departments[0].id) : '',
    });

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/team/invites', {
            onSuccess: () => {
                toast.success(t('team.invited'));
                reset('email');
                setOpen(false);
            },
        });
    };

    return (
        <>
            <Head title={t('team.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('team.title')}
                    subtitle={t('team.subtitle')}
                    actions={
                        canManage ? (
                            <FormDialog
                                open={open}
                                onOpenChange={setOpen}
                                title={t('team.invite')}
                                description={t('team.subtitle')}
                                action="/team/invites"
                                onSubmit={handleSubmit}
                                processing={processing}
                                trigger={
                                    <Button type="button">
                                        <Plus
                                            className="mr-1.5 size-4"
                                            aria-hidden="true"
                                        />
                                        {t('team.invite')}
                                    </Button>
                                }
                            >
                                <FormField
                                    id="invite-email"
                                    name="email"
                                    type="email"
                                    label={t('team.email')}
                                    required
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    error={errors.email}
                                    placeholder="staff@perusahaan.com"
                                />

                                <RadioCardGroup
                                    legend={t('team.role')}
                                    name="role"
                                    value={data.role}
                                    onChange={(val) => setData('role', val)}
                                    options={[
                                        {
                                            value: 'requester',
                                            label: t('roles.requester'),
                                        },
                                        {
                                            value: 'approver',
                                            label: t('roles.approver'),
                                        },
                                        {
                                            value: 'finance',
                                            label: t('roles.finance'),
                                        },
                                        {
                                            value: 'admin',
                                            label: t('roles.admin'),
                                        },
                                    ]}
                                />

                                <FormField
                                    id="invite-dept"
                                    label={t('team.department')}
                                >
                                    <select
                                        id="invite-dept"
                                        name="department_id"
                                        value={data.department_id}
                                        onChange={(e) =>
                                            setData(
                                                'department_id',
                                                e.target.value,
                                            )
                                        }
                                        className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base"
                                    >
                                        <option value="">
                                            {t('common.none')}
                                        </option>
                                        {departments.map((d) => (
                                            <option key={d.id} value={d.id}>
                                                [{d.code}] {d.name}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>
                            </FormDialog>
                        ) : null
                    }
                />

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Users className="size-4" aria-hidden="true" />
                            {t('team.members')} ({members.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b text-xs text-muted-foreground uppercase">
                                        <th className="pb-2 font-medium">
                                            {t('team.members')}
                                        </th>
                                        <th className="pb-2 font-medium">
                                            {t('team.department')}
                                        </th>
                                        <th className="pb-2 text-right font-medium">
                                            {t('team.role')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {members.map((member) => (
                                        <tr key={member.id}>
                                            <td className="py-3 pr-3">
                                                <p className="font-medium">
                                                    {member.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {member.email}
                                                </p>
                                            </td>
                                            <td className="py-3 pr-3 text-muted-foreground">
                                                {member.department?.name ?? '-'}
                                            </td>
                                            <td className="py-3 text-right">
                                                <StatusBadge
                                                    value={member.role}
                                                    namespace="roles"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Mail className="size-4" aria-hidden="true" />
                            {t('team.pending_invites')} ({invites.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {invites.length === 0 ? (
                            <EmptyState message={t('team.empty_invites')} />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b text-xs text-muted-foreground uppercase">
                                            <th className="pb-2 font-medium">
                                                {t('team.email')}
                                            </th>
                                            <th className="pb-2 font-medium">
                                                {t('team.department')}
                                            </th>
                                            <th className="pb-2 font-medium">
                                                {t('team.invited_by')}
                                            </th>
                                            <th className="pb-2 text-right font-medium">
                                                {t('team.role')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {invites.map((invite) => (
                                            <tr key={invite.id}>
                                                <td className="py-3 pr-3 font-medium">
                                                    {invite.email}
                                                </td>
                                                <td className="py-3 pr-3 text-muted-foreground">
                                                    {invite.department ?? '-'}
                                                </td>
                                                <td className="py-3 pr-3 text-muted-foreground">
                                                    {invite.inviter ?? '-'}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <StatusBadge
                                                        value={invite.role}
                                                        namespace="roles"
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

TeamIndex.layout = {
    breadcrumbs: [{ title: 'Team', href: '/team' }],
};
