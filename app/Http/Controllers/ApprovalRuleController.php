<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRule;
use App\Models\ApprovalRuleStep;
use App\Models\Department;
use App\Models\User;
use App\Support\AuditLogger;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ApprovalRuleController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();
        abort_if($organization === null, 403);

        $rules = ApprovalRule::query()
            ->with(['department:id,code,name', 'steps.approver:id,name'])
            ->orderBy('priority')
            ->orderBy('min_amount')
            ->get()
            ->map(static fn (ApprovalRule $rule): array => [
                'id' => $rule->id,
                'name' => $rule->name,
                'department' => $rule->department ? [
                    'id' => $rule->department->id,
                    'code' => $rule->department->code,
                    'name' => $rule->department->name,
                ] : null,
                'min_amount' => (float) $rule->min_amount,
                'max_amount' => $rule->max_amount !== null ? (float) $rule->max_amount : null,
                'priority' => $rule->priority,
                'is_active' => $rule->is_active,
                'steps' => $rule->steps->map(static fn (ApprovalRuleStep $step): array => [
                    'step_order' => $step->step_order,
                    'approver_type' => $step->approver_type,
                    'approver_user_id' => $step->approver_user_id,
                    'approver_name' => $step->approver?->name,
                ])->all(),
            ])
            ->all();

        $departments = Department::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'code', 'name'])
            ->map(static fn (Department $dept): array => [
                'id' => $dept->id,
                'code' => $dept->code,
                'name' => $dept->name,
            ])
            ->all();

        $members = $organization->users()
            ->wherePivot('is_active', true)
            ->orderBy('users.name')
            ->get(['users.id', 'users.name'])
            ->map(static fn (User $member): array => [
                'id' => $member->id,
                'name' => $member->name,
            ])
            ->all();

        return Inertia::render('approval-rules/index', [
            'rules' => $rules,
            'departments' => $departments,
            'members' => $members,
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageApprovalRules(), 403);

        $memberIds = $organization->members()->where('is_active', true)->pluck('user_id')->all();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'department_id' => [
                'nullable',
                'integer',
                Rule::exists('departments', 'id')->where('organization_id', $organization->id),
            ],
            'min_amount' => ['required', 'numeric', 'min:0'],
            'max_amount' => ['nullable', 'numeric', 'gt:min_amount'],
            'priority' => ['required', 'integer', 'min:1', 'max:999'],
            'steps' => ['required', 'array', 'min:1', 'max:5'],
            'steps.*.approver_type' => ['required', 'string', 'in:department_manager,role_finance,role_owner,specific_user'],
            'steps.*.approver_user_id' => ['nullable', 'integer', Rule::in($memberIds)],
        ]);

        DB::transaction(function () use ($validated, $request): void {
            $rule = ApprovalRule::create([
                'name' => trim((string) $validated['name']),
                'department_id' => $validated['department_id'] ?? null,
                'min_amount' => $validated['min_amount'],
                'max_amount' => $validated['max_amount'] ?? null,
                'priority' => (int) $validated['priority'],
                'is_active' => true,
            ]);

            foreach (array_values($validated['steps']) as $index => $stepData) {
                $approverType = (string) $stepData['approver_type'];

                ApprovalRuleStep::create([
                    'approval_rule_id' => $rule->id,
                    'step_order' => $index + 1,
                    'approver_type' => $approverType,
                    'approver_user_id' => $approverType === 'specific_user' ? ($stepData['approver_user_id'] ?? null) : null,
                ]);
            }

            AuditLogger::record(
                event: 'approval_rule.created',
                auditable: $rule,
                actor: $request->user(),
                newValues: ['name' => $rule->name, 'min_amount' => (float) $rule->min_amount],
            );
        });

        return back()->with('success', __('app.approval_rules.created'));
    }

    public function destroy(Request $request, ApprovalRule $approvalRule, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageApprovalRules(), 403);
        abort_if($approvalRule->organization_id !== $organization->id, 404);

        AuditLogger::record(
            event: 'approval_rule.deleted',
            auditable: $approvalRule,
            actor: $request->user(),
            oldValues: ['name' => $approvalRule->name],
        );

        $approvalRule->delete();

        return back()->with('success', __('app.approval_rules.deleted'));
    }
}
