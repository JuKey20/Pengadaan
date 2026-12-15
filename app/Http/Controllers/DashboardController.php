<?php

namespace App\Http\Controllers;

use App\Enums\InvoiceMatchStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Models\ApprovalStep;
use App\Models\AuditLog;
use App\Models\Budget;
use App\Models\Department;
use App\Models\PurchaseOrder;
use App\Models\PurchaseRequest;
use App\Models\Vendor;
use App\Models\VendorInvoice;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $accessibleDepartmentIds = $user->accessibleDepartmentIds($organization);
        $today = now()->toDateString();

        $budgetQuery = Budget::query()
            ->whereDate('start_dt', '<=', $today)
            ->whereDate('end_dt', '>=', $today);

        $poQuery = PurchaseOrder::query()
            ->whereIn('status', [
                PurchaseOrderStatus::Issued,
                PurchaseOrderStatus::Sent,
                PurchaseOrderStatus::VendorConfirmed,
                PurchaseOrderStatus::PartiallyReceived,
            ]);

        $prQuery = PurchaseRequest::query()
            ->with(['department:id,code,name', 'requester:id,name']);

        if ($accessibleDepartmentIds !== null) {
            $budgetQuery->whereIn('dept_id', $accessibleDepartmentIds);
            $poQuery->whereIn('dept_id', $accessibleDepartmentIds);
            $prQuery->whereIn('dept_id', $accessibleDepartmentIds);
        }

        $totalActiveBudget = (float) $budgetQuery->sum('alloc_amt');

        $pendingMyApprovals = ApprovalStep::query()
            ->where('aprv_uid', $user->id)
            ->where('status', 'pending')
            ->whereHas('purchaseRequest', static fn ($q) => $q->where('status', PurchaseRequestStatus::PendingApproval))
            ->whereNotExists(static function ($sub): void {
                $sub->selectRaw('1')
                    ->from('pr_aprvs as prev_step')
                    ->whereColumn('prev_step.pr_id', 'pr_aprvs.pr_id')
                    ->where('prev_step.status', 'pending')
                    ->whereColumn('prev_step.step_no', '<', 'pr_aprvs.step_no');
            })
            ->count();

        $openPurchaseOrdersCount = (clone $poQuery)->count();
        $openPurchaseOrdersValue = (float) $poQuery->sum('total_amt');

        $flaggedVariancesCount = VendorInvoice::query()
            ->where('match_stat', InvoiceMatchStatus::VarianceDetected)
            ->when(
                $accessibleDepartmentIds !== null,
                fn ($q) => $q->whereHas('purchaseOrder', fn ($poQ) => $poQ->whereIn('dept_id', $accessibleDepartmentIds))
            )
            ->count();

        $recentRequests = $prQuery
            ->latest()
            ->limit(6)
            ->get()
            ->map(static fn (PurchaseRequest $pr): array => [
                'ulid' => $pr->ulid,
                'pr_number' => $pr->pr_no,
                'title' => $pr->title,
                'purchase_type' => $pr->buy_type->value,
                'department' => $pr->department?->name,
                'requester' => $pr->requester?->name,
                'currency' => $pr->currency,
                'total_amount' => (float) $pr->total_amt,
                'status' => $pr->status->value,
                'over_budget_flagged' => $pr->over_bgt,
                'created_at' => $pr->created_at?->toIso8601String(),
            ])
            ->all();

        $recentAuditLogs = AuditLog::query()
            ->latest('created_at')
            ->limit(8)
            ->get()
            ->map(static fn (AuditLog $log): array => [
                'id' => $log->id,
                'actor_label' => $log->actor_lbl,
                'event' => $log->event,
                'created_at' => $log->created_at->toIso8601String(),
            ])
            ->all();

        return Inertia::render('dashboard', [
            'metrics' => [
                'total_active_budget' => $totalActiveBudget,
                'pending_my_approvals' => $pendingMyApprovals,
                'open_purchase_orders_count' => $openPurchaseOrdersCount,
                'open_purchase_orders_value' => $openPurchaseOrdersValue,
                'flagged_variances_count' => $flaggedVariancesCount,
                'departments_count' => Department::where('is_active', true)->count(),
                'vendors_count' => Vendor::where('is_active', true)->count(),
            ],
            'recentRequests' => $recentRequests,
            'recentAuditLogs' => $recentAuditLogs,
        ]);
    }
}
