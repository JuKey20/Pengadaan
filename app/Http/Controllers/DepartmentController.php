<?php

namespace App\Http\Controllers;

use App\Domain\Billing\Services\SubscriptionGuardService;
use App\Domain\Budget\Services\BudgetGuardService;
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

class DepartmentController extends Controller
{
    public function index(Request $request, TenantContext $tenantContext, BudgetGuardService $budgetGuard): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $accessibleDepartmentIds = $user->accessibleDepartmentIds($organization);
        $today = now()->toDateString();

        $departmentsQuery = Department::query()
            ->with([
                'manager:id,name,email',
                'managers:id,name,email',
                'budgets' => fn ($q) => $q
                    ->whereDate('start_dt', '<=', $today)
                    ->whereDate('end_dt', '>=', $today)
                    ->orderByDesc('start_dt'),
            ])
            ->orderBy('name');

        if ($accessibleDepartmentIds !== null) {
            $departmentsQuery->whereIn('id', $accessibleDepartmentIds);
        }

        $departments = $departmentsQuery->get()->map(static function (Department $department) use ($budgetGuard): array {
            $activeBudget = $department->budgets->first();
            $budgetSummary = $activeBudget ? $budgetGuard->summarizeBudget($activeBudget) : null;

            return [
                'id' => $department->id,
                'code' => $department->code,
                'name' => $department->name,
                'is_active' => $department->is_active,
                'manager' => $department->manager ? [
                    'id' => $department->manager->id,
                    'name' => $department->manager->name,
                ] : null,
                'additional_managers' => $department->managers->map(static fn (User $m): array => [
                    'id' => $m->id,
                    'name' => $m->name,
                ])->all(),
                'active_budget' => $budgetSummary ? [
                    'currency' => $activeBudget->currency,
                    ...$budgetSummary,
                ] : null,
            ];
        })->all();

        $members = $organization->users()
            ->wherePivot('is_active', true)
            ->orderBy('users.name')
            ->get(['users.id', 'users.name', 'users.email'])
            ->map(static fn (User $member): array => [
                'id' => $member->id,
                'name' => $member->name,
                'email' => $member->email,
            ])
            ->all();

        return Inertia::render('departments/index', [
            'departments' => $departments,
            'members' => $members,
        ]);
    }

    public function store(
        Request $request,
        TenantContext $tenantContext,
        SubscriptionGuardService $subscriptionGuard,
    ): RedirectResponse {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageMasterData(), 403);

        try {
            $subscriptionGuard->assertCanAddDepartment($organization);
        } catch (\InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        $memberIds = $organization->members()->where('is_active', true)->pluck('user_id')->all();

        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:32',
                Rule::unique('depts', 'code')->where('org_id', $organization->id),
            ],
            'name' => ['required', 'string', 'max:120'],
            'manager_user_id' => ['nullable', 'integer', Rule::in($memberIds)],
            'additional_manager_ids' => ['nullable', 'array'],
            'additional_manager_ids.*' => ['integer', Rule::in($memberIds)],
        ]);

        DB::transaction(function () use ($validated, $organization, $request): void {
            $department = Department::create([
                'code' => strtoupper(trim((string) $validated['code'])),
                'name' => trim((string) $validated['name']),
                'mgr_id' => $validated['manager_user_id'] ?? null,
                'is_active' => true,
            ]);

            $additionalIds = array_values(array_unique(array_map(
                static fn (mixed $id): int => (int) $id,
                $validated['additional_manager_ids'] ?? []
            )));

            if ($additionalIds !== []) {
                $syncData = [];
                foreach ($additionalIds as $managerId) {
                    $syncData[$managerId] = ['org_id' => $organization->id];
                }
                $department->managers()->sync($syncData);
            }

            AuditLogger::record(
                event: 'department.created',
                auditable: $department,
                actor: $request->user(),
                newValues: ['code' => $department->code, 'name' => $department->name],
            );
        });

        return back()->with('success', __('app.departments.created'));
    }

    public function update(Request $request, Department $department, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageMasterData(), 403);
        abort_if($department->org_id !== $organization->id, 404);

        $memberIds = $organization->members()->where('is_active', true)->pluck('user_id')->all();

        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:32',
                Rule::unique('depts', 'code')
                    ->where('org_id', $organization->id)
                    ->ignore($department->id),
            ],
            'name' => ['required', 'string', 'max:120'],
            'manager_user_id' => ['nullable', 'integer', Rule::in($memberIds)],
            'additional_manager_ids' => ['nullable', 'array'],
            'additional_manager_ids.*' => ['integer', Rule::in($memberIds)],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($validated, $department, $organization, $request): void {
            $oldValues = ['code' => $department->code, 'name' => $department->name, 'is_active' => $department->is_active];

            $department->update([
                'code' => strtoupper(trim((string) $validated['code'])),
                'name' => trim((string) $validated['name']),
                'mgr_id' => $validated['manager_user_id'] ?? null,
                'is_active' => (bool) ($validated['is_active'] ?? $department->is_active),
            ]);

            if (array_key_exists('additional_manager_ids', $validated)) {
                $syncData = [];
                foreach ($validated['additional_manager_ids'] ?? [] as $managerId) {
                    $syncData[(int) $managerId] = ['org_id' => $organization->id];
                }
                $department->managers()->sync($syncData);
            }

            AuditLogger::record(
                event: 'department.updated',
                auditable: $department,
                actor: $request->user(),
                oldValues: $oldValues,
                newValues: ['code' => $department->code, 'name' => $department->name, 'is_active' => $department->is_active],
            );
        });

        return back()->with('success', __('app.departments.updated'));
    }
}
