<?php

namespace App\Http\Controllers;

use App\Domain\Budget\Services\BudgetGuardService;
use App\Models\Budget;
use App\Models\Department;
use App\Support\AuditLogger;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BudgetController extends Controller
{
    public function index(Request $request, TenantContext $tenantContext, BudgetGuardService $budgetGuard): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $accessibleDepartmentIds = $user->accessibleDepartmentIds($organization);

        $budgetsQuery = Budget::query()
            ->with('department:id,code,name')
            ->orderByDesc('period_start');

        $departmentsQuery = Department::query()
            ->where('is_active', true)
            ->orderBy('name');

        if ($accessibleDepartmentIds !== null) {
            $budgetsQuery->whereIn('department_id', $accessibleDepartmentIds);
            $departmentsQuery->whereIn('id', $accessibleDepartmentIds);
        }

        $budgets = $budgetsQuery->get()->map(static function (Budget $budget) use ($budgetGuard): array {
            $summary = $budgetGuard->summarizeBudget($budget);

            return [
                'id' => $budget->id,
                'department' => $budget->department ? [
                    'id' => $budget->department->id,
                    'code' => $budget->department->code,
                    'name' => $budget->department->name,
                ] : null,
                'period_type' => $budget->period_type,
                'period_start' => $budget->period_start->toDateString(),
                'period_end' => $budget->period_end->toDateString(),
                'currency' => $budget->currency,
                'notes' => $budget->notes,
                ...$summary,
            ];
        })->all();

        $departments = $departmentsQuery->get(['id', 'code', 'name'])
            ->map(static fn (Department $dept): array => [
                'id' => $dept->id,
                'code' => $dept->code,
                'name' => $dept->name,
            ])
            ->all();

        return Inertia::render('budgets/index', [
            'budgets' => $budgets,
            'departments' => $departments,
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageMasterData(), 403);

        $validated = $request->validate([
            'department_id' => [
                'required',
                'integer',
                Rule::exists('departments', 'id')->where('organization_id', $organization->id),
            ],
            'period_type' => ['required', 'string', 'in:monthly,quarterly,annual'],
            'period_start' => ['required', 'date'],
            'period_end' => ['required', 'date', 'after_or_equal:period_start'],
            'allocated_amount' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $budget = Budget::create([
            'department_id' => (int) $validated['department_id'],
            'period_type' => (string) $validated['period_type'],
            'period_start' => $validated['period_start'],
            'period_end' => $validated['period_end'],
            'currency' => $organization->default_currency,
            'allocated_amount' => $validated['allocated_amount'],
            'notes' => $validated['notes'] ?? null,
        ]);

        AuditLogger::record(
            event: 'budget.created',
            auditable: $budget,
            actor: $request->user(),
            newValues: [
                'department_id' => $budget->department_id,
                'period_type' => $budget->period_type,
                'allocated_amount' => (float) $budget->allocated_amount,
            ],
        );

        return back()->with('success', __('app.budgets.created'));
    }
}
