import { Head, useForm, usePage } from '@inertiajs/react';
import { Building2, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { BudgetProgressBar } from '@/components/pengadaan/budget-progress-bar';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type MemberOption = {
    id: number;
    name: string;
    email: string;
};

type DepartmentRow = {
    id: number;
    code: string;
    name: string;
    is_active: boolean;
    manager: { id: number; name: string } | null;
    additional_managers: { id: number; name: string }[];
    active_budget: {
        currency: string;
        allocated: number;
        committed: number;
        spent: number;
        available: number;
        utilization_percent: number;
    } | null;
};

type DepartmentsPageProps = {
    departments: DepartmentRow[];
    members: MemberOption[];
};

export default function DepartmentsIndex({
    departments,
    members,
}: DepartmentsPageProps) {
    const { tenant } = usePage().props;
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    const canManage = tenant?.permissions.can_manage_master_data ?? false;

    const { data, setData, post, processing, errors, reset } = useForm({
        code: '',
        name: '',
        manager_user_id: '',
        additional_manager_ids: [] as number[],
    });

    const toggleAdditionalManager = (userId: number): void => {
        setData(
            'additional_manager_ids',
            data.additional_manager_ids.includes(userId)
                ? data.additional_manager_ids.filter((id) => id !== userId)
                : [...data.additional_manager_ids, userId],
        );
    };

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/departments', {
            onSuccess: () => {
                toast.success(t('departments.created'));
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <>
            <Head title={t('departments.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('departments.title')}
                    subtitle={t('departments.subtitle')}
                    actions={
                        canManage ? (
                            <FormDialog
                                open={open}
                                onOpenChange={setOpen}
                                title={t('departments.add')}
                                description={t('departments.subtitle')}
                                action="/departments"
                                onSubmit={handleSubmit}
                                processing={processing}
                                trigger={
                                    <Button type="button">
                                        <Plus
                                            className="mr-1.5 size-4"
                                            aria-hidden="true"
                                        />
                                        {t('departments.add')}
                                    </Button>
                                }
                            >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <FormField
                                        id="dept-code"
                                        name="code"
                                        label={t('departments.code')}
                                        required
                                        value={data.code}
                                        onChange={(e) =>
                                            setData('code', e.target.value)
                                        }
                                        placeholder="OPS-JKT"
                                        autoCorrect="off"
                                        spellCheck={false}
                                        error={errors.code}
                                    />
                                    <FormField
                                        id="dept-name"
                                        name="name"
                                        label={t('departments.name')}
                                        required
                                        value={data.name}
                                        onChange={(e) =>
                                            setData('name', e.target.value)
                                        }
                                        placeholder="Cabang Jakarta Selatan"
                                        error={errors.name}
                                        className="sm:col-span-2"
                                    />
                                </div>

                                <FormField
                                    id="dept-manager"
                                    label={t('departments.primary_manager')}
                                >
                                    <select
                                        id="dept-manager"
                                        name="manager_user_id"
                                        value={data.manager_user_id}
                                        onChange={(e) =>
                                            setData(
                                                'manager_user_id',
                                                e.target.value,
                                            )
                                        }
                                        className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base"
                                    >
                                        <option value="">
                                            {t('common.none')}
                                        </option>
                                        {members.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.name} ({m.email})
                                            </option>
                                        ))}
                                    </select>
                                </FormField>

                                {members.length > 0 && (
                                    <fieldset className="space-y-2">
                                        <legend className="text-sm font-medium">
                                            {t(
                                                'departments.additional_managers',
                                            )}
                                        </legend>
                                        <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-md border p-2.5">
                                            {members.map((member) => (
                                                <label
                                                    key={member.id}
                                                    htmlFor={`add-mgr-${member.id}`}
                                                    className="flex cursor-pointer items-center gap-2 text-sm"
                                                >
                                                    <input
                                                        id={`add-mgr-${member.id}`}
                                                        type="checkbox"
                                                        checked={data.additional_manager_ids.includes(
                                                            member.id,
                                                        )}
                                                        onChange={() =>
                                                            toggleAdditionalManager(
                                                                member.id,
                                                            )
                                                        }
                                                        className="size-4 accent-primary"
                                                    />
                                                    <span>{member.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </fieldset>
                                )}
                            </FormDialog>
                        ) : null
                    }
                />

                {departments.length === 0 ? (
                    <Card>
                        <CardContent>
                            <EmptyState message={t('departments.empty')} />
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {departments.map((dept) => (
                            <Card key={dept.id}>
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <Building2
                                                className="size-4 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            <CardTitle className="text-base">
                                                {dept.name}
                                            </CardTitle>
                                        </div>
                                        <Badge
                                            variant="outline"
                                            className="font-mono text-xs"
                                        >
                                            {dept.code}
                                        </Badge>
                                    </div>
                                    <CardDescription>
                                        {t('departments.primary_manager')}:{' '}
                                        {dept.manager?.name ?? '-'}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    {dept.additional_managers.length > 0 && (
                                        <div className="flex flex-wrap gap-1">
                                            {dept.additional_managers.map(
                                                (m) => (
                                                    <Badge
                                                        key={m.id}
                                                        variant="secondary"
                                                        className="text-xs font-normal"
                                                    >
                                                        {m.name}
                                                    </Badge>
                                                ),
                                            )}
                                        </div>
                                    )}

                                    {dept.active_budget ? (
                                        <BudgetProgressBar
                                            allocated={
                                                dept.active_budget.allocated
                                            }
                                            available={
                                                dept.active_budget.available
                                            }
                                            utilizationPercent={
                                                dept.active_budget
                                                    .utilization_percent
                                            }
                                            currency={
                                                dept.active_budget.currency
                                            }
                                        />
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            {t('budgets.empty')}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

DepartmentsIndex.layout = {
    breadcrumbs: [{ title: 'Departments', href: '/departments' }],
};
