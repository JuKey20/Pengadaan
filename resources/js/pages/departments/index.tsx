import { Head, useForm, usePage } from '@inertiajs/react';
import { Building2, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    const { t, formatCurrency } = useTranslation();
    const [open, setOpen] = useState(false);

    const canManage = tenant?.permissions.can_manage_master_data ?? false;

    const { data, setData, post, processing, errors, reset } = useForm({
        code: '',
        name: '',
        manager_user_id: '',
        additional_manager_ids: [] as number[],
    });

    const toggleAdditionalManager = (userId: number): void => {
        if (data.additional_manager_ids.includes(userId)) {
            setData(
                'additional_manager_ids',
                data.additional_manager_ids.filter((id) => id !== userId),
            );
        } else {
            setData('additional_manager_ids', [
                ...data.additional_manager_ids,
                userId,
            ]);
        }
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
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('departments.title')}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('departments.subtitle')}
                        </p>
                    </div>

                    {canManage && (
                        <Dialog open={open} onOpenChange={setOpen}>
                            <DialogTrigger asChild>
                                <Button type="button">
                                    <Plus
                                        className="mr-1.5 size-4"
                                        aria-hidden="true"
                                    />
                                    {t('departments.add')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>
                                        {t('departments.add')}
                                    </DialogTitle>
                                    <DialogDescription>
                                        {t('departments.subtitle')}
                                    </DialogDescription>
                                </DialogHeader>
                                <form
                                    method="POST"
                                    action="/departments"
                                    onSubmit={handleSubmit}
                                    className="space-y-4"
                                >
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="dept-code">
                                                {t('departments.code')}
                                            </Label>
                                            <Input
                                                id="dept-code"
                                                name="code"
                                                required
                                                value={data.code}
                                                onChange={(e) =>
                                                    setData(
                                                        'code',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="OPS-JKT"
                                                autoCorrect="off"
                                                spellCheck={false}
                                                aria-invalid={
                                                    errors.code
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                aria-describedby={
                                                    errors.code
                                                        ? 'dept-code-err'
                                                        : undefined
                                                }
                                                className="min-h-11 text-base"
                                            />
                                            {errors.code && (
                                                <p
                                                    id="dept-code-err"
                                                    role="alert"
                                                    className="text-sm text-destructive"
                                                >
                                                    {errors.code}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2 sm:col-span-2">
                                            <Label htmlFor="dept-name">
                                                {t('departments.name')}
                                            </Label>
                                            <Input
                                                id="dept-name"
                                                name="name"
                                                required
                                                value={data.name}
                                                onChange={(e) =>
                                                    setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Cabang Jakarta Selatan"
                                                aria-invalid={
                                                    errors.name
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                aria-describedby={
                                                    errors.name
                                                        ? 'dept-name-err'
                                                        : undefined
                                                }
                                                className="min-h-11 text-base"
                                            />
                                            {errors.name && (
                                                <p
                                                    id="dept-name-err"
                                                    role="alert"
                                                    className="text-sm text-destructive"
                                                >
                                                    {errors.name}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="dept-manager">
                                            {t('departments.primary_manager')}
                                        </Label>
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
                                    </div>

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
                                                        <span>
                                                            {member.name}
                                                        </span>
                                                    </label>
                                                ))}
                                            </div>
                                        </fieldset>
                                    )}

                                    <div className="flex justify-end gap-2 pt-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setOpen(false)}
                                        >
                                            {t('common.cancel')}
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {t('common.save')}
                                        </Button>
                                    </div>
                                </form>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>

                {departments.length === 0 ? (
                    <Card>
                        <CardContent className="py-12 text-center text-sm text-muted-foreground">
                            {t('departments.empty')}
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
                                        <div className="space-y-1.5 rounded-md border bg-muted/30 p-3">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-muted-foreground">
                                                    {t(
                                                        'departments.active_budget',
                                                    )}
                                                </span>
                                                <span className="font-medium tabular-nums">
                                                    {
                                                        dept.active_budget
                                                            .utilization_percent
                                                    }
                                                    %
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                                                <div
                                                    className="h-full bg-primary transition-all"
                                                    style={{
                                                        width: `${Math.min(100, dept.active_budget.utilization_percent)}%`,
                                                    }}
                                                />
                                            </div>
                                            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                                                <span>
                                                    {t('budgets.available')}:{' '}
                                                    {formatCurrency(
                                                        dept.active_budget
                                                            .available,
                                                        dept.active_budget
                                                            .currency,
                                                    )}
                                                </span>
                                                <span>
                                                    {formatCurrency(
                                                        dept.active_budget
                                                            .allocated,
                                                        dept.active_budget
                                                            .currency,
                                                    )}
                                                </span>
                                            </div>
                                        </div>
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
