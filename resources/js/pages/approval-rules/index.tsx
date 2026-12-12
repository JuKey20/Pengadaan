import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, GitBranch, Plus, Trash2 } from 'lucide-react';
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

type RuleStep = {
    step_order: number;
    approver_type: string;
    approver_user_id: number | null;
    approver_name: string | null;
};

type ApprovalRuleRow = {
    id: number;
    name: string;
    department: { id: number; code: string; name: string } | null;
    min_amount: number;
    max_amount: number | null;
    priority: number;
    is_active: boolean;
    steps: RuleStep[];
};

type OptionItem = {
    id: number;
    name: string;
    code?: string;
};

type ApprovalRulesProps = {
    rules: ApprovalRuleRow[];
    departments: OptionItem[];
    members: OptionItem[];
};

type FormStep = {
    approver_type:
        | 'department_manager'
        | 'role_finance'
        | 'role_owner'
        | 'specific_user';
    approver_user_id: string;
};

export default function ApprovalRulesIndex({
    rules,
    departments,
    members,
}: ApprovalRulesProps) {
    const { tenant } = usePage().props;
    const { t, formatCurrency } = useTranslation();
    const [open, setOpen] = useState(false);

    const canManage = tenant?.permissions.can_manage_approval_rules ?? false;
    const currency = tenant?.default_currency ?? 'IDR';

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        department_id: '',
        min_amount: '0',
        max_amount: '',
        priority: '10',
        steps: [
            { approver_type: 'department_manager', approver_user_id: '' },
        ] as FormStep[],
    });

    const addStep = (): void => {
        if (data.steps.length >= 5) {
            return;
        }
        setData('steps', [
            ...data.steps,
            { approver_type: 'role_finance', approver_user_id: '' },
        ]);
    };

    const removeStep = (index: number): void => {
        if (data.steps.length <= 1) {
            return;
        }
        setData(
            'steps',
            data.steps.filter((_, i) => i !== index),
        );
    };

    const updateStep = (index: number, patch: Partial<FormStep>): void => {
        setData(
            'steps',
            data.steps.map((step, i) =>
                i === index ? { ...step, ...patch } : step,
            ),
        );
    };

    const handleSubmit = (e: FormEvent): void => {
        e.preventDefault();
        post('/approval-rules', {
            onSuccess: () => {
                toast.success(t('approval_rules.created'));
                reset();
                setOpen(false);
            },
        });
    };

    const handleDelete = (ruleId: number): void => {
        router.delete(`/approval-rules/${ruleId}`, {
            onSuccess: () => toast.success(t('approval_rules.deleted')),
        });
    };

    return (
        <>
            <Head title={t('approval_rules.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('approval_rules.title')}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('approval_rules.subtitle')}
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
                                    {t('approval_rules.add')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                                <DialogHeader>
                                    <DialogTitle>
                                        {t('approval_rules.add')}
                                    </DialogTitle>
                                    <DialogDescription>
                                        {t('approval_rules.subtitle')}
                                    </DialogDescription>
                                </DialogHeader>
                                <form
                                    method="POST"
                                    action="/approval-rules"
                                    onSubmit={handleSubmit}
                                    className="space-y-4"
                                >
                                    <div className="space-y-2">
                                        <Label htmlFor="rule-name">
                                            {t('approval_rules.name')}
                                        </Label>
                                        <Input
                                            id="rule-name"
                                            name="name"
                                            required
                                            value={data.name}
                                            onChange={(e) =>
                                                setData('name', e.target.value)
                                            }
                                            placeholder="Persetujuan > Rp 5 Juta"
                                            aria-invalid={
                                                errors.name ? 'true' : 'false'
                                            }
                                            aria-describedby={
                                                errors.name
                                                    ? 'rule-name-err'
                                                    : undefined
                                            }
                                            className="min-h-11 text-base"
                                        />
                                        {errors.name && (
                                            <p
                                                id="rule-name-err"
                                                role="alert"
                                                className="text-sm text-destructive"
                                            >
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-2 sm:col-span-2">
                                            <Label htmlFor="rule-dept">
                                                {t('approval_rules.scope')}
                                            </Label>
                                            <select
                                                id="rule-dept"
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
                                                    {t(
                                                        'approval_rules.all_departments',
                                                    )}
                                                </option>
                                                {departments.map((d) => (
                                                    <option
                                                        key={d.id}
                                                        value={d.id}
                                                    >
                                                        {d.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="rule-priority">
                                                {t('approval_rules.priority')}
                                            </Label>
                                            <Input
                                                id="rule-priority"
                                                name="priority"
                                                type="text"
                                                inputMode="numeric"
                                                required
                                                value={data.priority}
                                                onChange={(e) =>
                                                    setData(
                                                        'priority',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="rule-min">
                                                {t('approval_rules.min_amount')}{' '}
                                                ({currency})
                                            </Label>
                                            <Input
                                                id="rule-min"
                                                name="min_amount"
                                                type="text"
                                                inputMode="decimal"
                                                required
                                                value={data.min_amount}
                                                onChange={(e) =>
                                                    setData(
                                                        'min_amount',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="rule-max">
                                                {t('approval_rules.max_amount')}{' '}
                                                ({currency})
                                            </Label>
                                            <Input
                                                id="rule-max"
                                                name="max_amount"
                                                type="text"
                                                inputMode="decimal"
                                                value={data.max_amount}
                                                onChange={(e) =>
                                                    setData(
                                                        'max_amount',
                                                        e.target.value,
                                                    )
                                                }
                                                className="min-h-11 text-base"
                                            />
                                        </div>
                                    </div>

                                    <fieldset className="space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <legend className="text-sm font-medium">
                                                {t('approval_rules.steps')}
                                            </legend>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={addStep}
                                            >
                                                <Plus
                                                    className="mr-1 size-3.5"
                                                    aria-hidden="true"
                                                />
                                                {t('approval_rules.add_step')}
                                            </Button>
                                        </div>

                                        <div className="space-y-2">
                                            {data.steps.map((step, index) => (
                                                <div
                                                    key={index}
                                                    className="flex flex-wrap items-center gap-2 rounded-md border p-2.5"
                                                >
                                                    <Badge variant="secondary">
                                                        #{index + 1}
                                                    </Badge>
                                                    <select
                                                        aria-label={`${t('approval_rules.approver_type')} #${index + 1}`}
                                                        value={
                                                            step.approver_type
                                                        }
                                                        onChange={(e) =>
                                                            updateStep(index, {
                                                                approver_type: e
                                                                    .target
                                                                    .value as FormStep['approver_type'],
                                                            })
                                                        }
                                                        className="min-h-10 flex-1 rounded-md border border-input bg-background px-2.5 text-sm"
                                                    >
                                                        <option value="department_manager">
                                                            {t(
                                                                'approval_rules.type_department_manager',
                                                            )}
                                                        </option>
                                                        <option value="role_finance">
                                                            {t(
                                                                'approval_rules.type_role_finance',
                                                            )}
                                                        </option>
                                                        <option value="role_owner">
                                                            {t(
                                                                'approval_rules.type_role_owner',
                                                            )}
                                                        </option>
                                                        <option value="specific_user">
                                                            {t(
                                                                'approval_rules.type_specific_user',
                                                            )}
                                                        </option>
                                                    </select>

                                                    {step.approver_type ===
                                                        'specific_user' && (
                                                        <select
                                                            aria-label={`User #${index + 1}`}
                                                            value={
                                                                step.approver_user_id
                                                            }
                                                            onChange={(e) =>
                                                                updateStep(
                                                                    index,
                                                                    {
                                                                        approver_user_id:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                    },
                                                                )
                                                            }
                                                            className="min-h-10 flex-1 rounded-md border border-input bg-background px-2.5 text-sm"
                                                        >
                                                            <option value="">
                                                                {t(
                                                                    'common.none',
                                                                )}
                                                            </option>
                                                            {members.map(
                                                                (m) => (
                                                                    <option
                                                                        key={
                                                                            m.id
                                                                        }
                                                                        value={
                                                                            m.id
                                                                        }
                                                                    >
                                                                        {m.name}
                                                                    </option>
                                                                ),
                                                            )}
                                                        </select>
                                                    )}

                                                    {data.steps.length > 1 && (
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            aria-label={t(
                                                                'common.delete',
                                                            )}
                                                            onClick={() =>
                                                                removeStep(
                                                                    index,
                                                                )
                                                            }
                                                        >
                                                            <Trash2
                                                                className="size-4 text-destructive"
                                                                aria-hidden="true"
                                                            />
                                                        </Button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </fieldset>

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

                {rules.length === 0 ? (
                    <Card>
                        <CardContent className="py-12 text-center text-sm text-muted-foreground">
                            {t('approval_rules.empty')}
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {rules.map((rule) => (
                            <Card key={rule.id}>
                                <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <GitBranch
                                                className="size-4 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            {rule.name}
                                        </CardTitle>
                                        <CardDescription className="mt-1">
                                            {rule.department
                                                ? rule.department.name
                                                : t(
                                                      'approval_rules.all_departments',
                                                  )}{' '}
                                            ·{' '}
                                            {formatCurrency(
                                                rule.min_amount,
                                                currency,
                                            )}{' '}
                                            –{' '}
                                            {rule.max_amount !== null
                                                ? formatCurrency(
                                                      rule.max_amount,
                                                      currency,
                                                  )
                                                : '∞'}
                                        </CardDescription>
                                    </div>

                                    {canManage && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                                handleDelete(rule.id)
                                            }
                                            aria-label={t('common.delete')}
                                        >
                                            <Trash2
                                                className="size-4 text-destructive"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {rule.steps.map((step, index) => (
                                            <div
                                                key={step.step_order}
                                                className="flex items-center gap-2"
                                            >
                                                <Badge
                                                    variant="secondary"
                                                    className="px-2.5 py-1"
                                                >
                                                    {step.step_order}.{' '}
                                                    {step.approver_type ===
                                                        'specific_user' &&
                                                    step.approver_name
                                                        ? step.approver_name
                                                        : t(
                                                              `approval_rules.type_${step.approver_type}`,
                                                              step.approver_type,
                                                          )}
                                                </Badge>
                                                {index <
                                                    rule.steps.length - 1 && (
                                                    <ArrowRight
                                                        className="size-4 text-muted-foreground"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

ApprovalRulesIndex.layout = {
    breadcrumbs: [{ title: 'Approval Rules', href: '/approval-rules' }],
};
