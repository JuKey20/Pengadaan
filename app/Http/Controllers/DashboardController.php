<?php

namespace App\Http\Controllers;

use App\Domain\Analytics\Services\DashboardAnalyticsService;
use App\Models\AuditLog;
use App\Models\PurchaseRequest;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardAnalyticsService $analytics,
    ) {}

    public function __invoke(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);

        $accessibleDepartmentIds = $user->accessibleDepartmentIds($organization);

        $prQuery = PurchaseRequest::forOrganization($organization->id)
            ->with(['department:id,code,name', 'requester:id,name']);

        if ($accessibleDepartmentIds !== null) {
            $prQuery->whereIn('dept_id', $accessibleDepartmentIds);
        }

        $recentRequests = array_values(
            $prQuery
                ->latest()
                ->limit(6)
                ->get()
                ->map(static fn (PurchaseRequest $pr): array => [
                    'ulid' => $pr->ulid,
                    'pr_number' => $pr->pr_no,
                    'title' => $pr->title,
                    'purchase_type' => $pr->buy_type->value,
                    'department' => $pr->department !== null ? $pr->department->name : null,
                    'requester' => $pr->requester !== null ? $pr->requester->name : null,
                    'currency' => $pr->currency,
                    'total_amount' => (float) $pr->total_amt,
                    'status' => $pr->status->value,
                    'over_budget_flagged' => $pr->over_bgt,
                    'created_at' => $pr->created_at?->toIso8601String(),
                ])
                ->all()
        );

        $canViewAuditLogs = $role->canManageOrganization();
        $recentAuditLogs = [];

        if ($canViewAuditLogs) {
            $recentAuditLogs = array_values(
                AuditLog::forOrganization($organization->id)
                    ->latest('created_at')
                    ->limit(8)
                    ->get()
                    ->map(static fn (AuditLog $log): array => [
                        'id' => $log->id,
                        'actor_label' => $log->actor_lbl,
                        'event' => $log->event,
                        'created_at' => $log->created_at->toIso8601String(),
                    ])
                    ->all()
            );
        }

        return Inertia::render('dashboard', [
            'metrics' => $this->analytics->buildExecutiveSummary($organization, $user),
            'analytics' => Inertia::defer(
                fn (): array => $this->analytics->buildDeferredAnalytics($organization, $user),
            ),
            'recentRequests' => $recentRequests,
            'recentAuditLogs' => $recentAuditLogs,
            'canViewAuditLogs' => $canViewAuditLogs,
            'canExportAccounting' => $role->canManageFinance(),
        ]);
    }
}
