<?php

namespace App\Domain\Analytics\Services;

use App\Domain\Budget\Services\BudgetGuardService;
use App\Enums\InvoiceMatchStatus;
use App\Enums\PaymentStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Models\ApprovalStep;
use App\Models\Budget;
use App\Models\Department;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;

class DashboardAnalyticsService
{
    public function __construct(
        private readonly BudgetGuardService $budgetGuard,
    ) {}

    /**
     * @return array{
     *     total_active_budget: float,
     *     budget_committed: float,
     *     budget_spent: float,
     *     budget_available: float,
     *     pending_my_approvals: int,
     *     open_purchase_orders_count: int,
     *     open_purchase_orders_value: float,
     *     flagged_variances_count: int,
     *     unpaid_matched_invoices_count: int,
     *     departments_count: int,
     *     vendors_count: int
     * }
     */
    public function buildExecutiveSummary(Organization $organization, User $user): array
    {
        $accessibleDepartmentIds = $user->accessibleDepartmentIds($organization);
        $today = now()->toDateString();

        $activeBudgetsQuery = Budget::forOrganization($organization->id)
            ->whereDate('start_dt', '<=', $today)
            ->whereDate('end_dt', '>=', $today);

        $poQuery = PurchaseOrder::forOrganization($organization->id)
            ->whereIn('status', [
                PurchaseOrderStatus::Issued,
                PurchaseOrderStatus::Sent,
                PurchaseOrderStatus::VendorConfirmed,
                PurchaseOrderStatus::PartiallyReceived,
            ]);

        if ($accessibleDepartmentIds !== null) {
            $activeBudgetsQuery->whereIn('dept_id', $accessibleDepartmentIds);
            $poQuery->whereIn('dept_id', $accessibleDepartmentIds);
        }

        $allocated = 0.0;
        $committed = 0.0;
        $spent = 0.0;
        $available = 0.0;

        foreach ($activeBudgetsQuery->get() as $budget) {
            $summary = $this->budgetGuard->summarizeBudget($budget);
            $allocated += $summary['allocated'];
            $committed += $summary['committed'];
            $spent += $summary['spent'];
            $available += $summary['available'];
        }

        $pendingMyApprovals = ApprovalStep::forOrganization($organization->id)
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

        $flaggedVariancesCount = VendorInvoice::forOrganization($organization->id)
            ->where('match_stat', InvoiceMatchStatus::VarianceDetected)
            ->when(
                $accessibleDepartmentIds !== null,
                static fn ($q) => $q->whereHas('purchaseOrder', static fn ($poQ) => $poQ->whereIn('dept_id', $accessibleDepartmentIds)),
            )
            ->count();

        $unpaidMatchedInvoicesCount = VendorInvoice::forOrganization($organization->id)
            ->whereIn('match_stat', [InvoiceMatchStatus::Matched, InvoiceMatchStatus::OverrideApproved])
            ->whereIn('pay_stat', [PaymentStatus::Unpaid, PaymentStatus::Scheduled])
            ->when(
                $accessibleDepartmentIds !== null,
                static fn ($q) => $q->whereHas('purchaseOrder', static fn ($poQ) => $poQ->whereIn('dept_id', $accessibleDepartmentIds)),
            )
            ->count();

        $departmentsCount = Department::forOrganization($organization->id)
            ->where('is_active', true)
            ->when(
                $accessibleDepartmentIds !== null,
                static fn ($q) => $q->whereIn('id', $accessibleDepartmentIds),
            )
            ->count();

        return [
            'total_active_budget' => round($allocated, 2),
            'budget_committed' => round($committed, 2),
            'budget_spent' => round($spent, 2),
            'budget_available' => round($available, 2),
            'pending_my_approvals' => $pendingMyApprovals,
            'open_purchase_orders_count' => $openPurchaseOrdersCount,
            'open_purchase_orders_value' => round($openPurchaseOrdersValue, 2),
            'flagged_variances_count' => $flaggedVariancesCount,
            'unpaid_matched_invoices_count' => $unpaidMatchedInvoicesCount,
            'departments_count' => $departmentsCount,
            'vendors_count' => Vendor::forOrganization($organization->id)->where('is_active', true)->count(),
        ];
    }

    /**
     * @return array{
     *     monthly_spend: list<array{month_key: string, month_label: string, committed: float, spent: float}>,
     *     department_utilization: list<array{dept_code: string, dept_name: string, allocated: float, committed: float, spent: float, available: float, utilization_percent: float}>,
     *     top_vendors: list<array{vendor_name: string, invoice_count: int, total_spend: float}>,
     *     match_breakdown: array{matched: int, override_approved: int, variance_detected: int, pending: int},
     *     payment_breakdown: array{unpaid: int, scheduled: int, paid: int}
     * }
     */
    public function buildDeferredAnalytics(Organization $organization, User $user): array
    {
        $accessibleDepartmentIds = $user->accessibleDepartmentIds($organization);
        $windowStart = now()->startOfMonth()->subMonths(5);
        $windowEnd = now()->endOfMonth();

        /** @var array<string, array{month_key: string, month_label: string, committed: float, spent: float}> $monthBuckets */
        $monthBuckets = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = now()->startOfMonth()->subMonths($i);
            $key = $month->format('Y-m');
            $monthBuckets[$key] = [
                'month_key' => $key,
                'month_label' => $month->format('M Y'),
                'committed' => 0.0,
                'spent' => 0.0,
            ];
        }

        $orders = PurchaseOrder::forOrganization($organization->id)
            ->where('status', '!=', PurchaseOrderStatus::Cancelled)
            ->whereBetween('created_at', [$windowStart, $windowEnd])
            ->when(
                $accessibleDepartmentIds !== null,
                static fn ($q) => $q->whereIn('dept_id', $accessibleDepartmentIds),
            )
            ->get(['total_amt', 'created_at']);

        foreach ($orders as $order) {
            if ($order->created_at === null) {
                continue;
            }
            $key = $order->created_at->format('Y-m');
            if (isset($monthBuckets[$key])) {
                $monthBuckets[$key]['committed'] = round($monthBuckets[$key]['committed'] + (float) $order->total_amt, 2);
            }
        }

        $allInvoices = VendorInvoice::forOrganization($organization->id)
            ->with(['vendor:id,name'])
            ->when(
                $accessibleDepartmentIds !== null,
                static fn ($q) => $q->whereHas('purchaseOrder', static fn ($poQ) => $poQ->whereIn('dept_id', $accessibleDepartmentIds)),
            )
            ->get(['id', 'vendor_id', 'inv_dt', 'total_amt', 'match_stat', 'pay_stat']);

        $matchBreakdown = [
            'matched' => 0,
            'override_approved' => 0,
            'variance_detected' => 0,
            'pending' => 0,
        ];
        $paymentBreakdown = [
            'unpaid' => 0,
            'scheduled' => 0,
            'paid' => 0,
        ];

        /** @var array<int, array{vendor_name: string, invoice_count: int, total_spend: float}> $vendorTotals */
        $vendorTotals = [];

        foreach ($allInvoices as $invoice) {
            $matchKey = $invoice->match_stat->value;
            if (array_key_exists($matchKey, $matchBreakdown)) {
                $matchBreakdown[$matchKey]++;
            }

            $payKey = $invoice->pay_stat->value;
            if (array_key_exists($payKey, $paymentBreakdown)) {
                $paymentBreakdown[$payKey]++;
            }

            $isApprovedSpend = in_array(
                $invoice->match_stat,
                [InvoiceMatchStatus::Matched, InvoiceMatchStatus::OverrideApproved],
                true,
            );

            if (! $isApprovedSpend) {
                continue;
            }

            $invMonthKey = $invoice->inv_dt->format('Y-m');
            if (isset($monthBuckets[$invMonthKey])) {
                $monthBuckets[$invMonthKey]['spent'] = round(
                    $monthBuckets[$invMonthKey]['spent'] + (float) $invoice->total_amt,
                    2,
                );
            }

            $vendorId = $invoice->vendor_id;
            if (! isset($vendorTotals[$vendorId])) {
                $vendorTotals[$vendorId] = [
                    'vendor_name' => $invoice->vendor !== null ? $invoice->vendor->name : '-',
                    'invoice_count' => 0,
                    'total_spend' => 0.0,
                ];
            }
            $vendorTotals[$vendorId]['invoice_count']++;
            $vendorTotals[$vendorId]['total_spend'] = round(
                $vendorTotals[$vendorId]['total_spend'] + (float) $invoice->total_amt,
                2,
            );
        }

        usort(
            $vendorTotals,
            static fn (array $a, array $b): int => $b['total_spend'] <=> $a['total_spend'],
        );
        $topVendors = array_slice($vendorTotals, 0, 5);

        $today = now()->toDateString();
        $activeBudgets = Budget::forOrganization($organization->id)
            ->with('department:id,code,name')
            ->whereDate('start_dt', '<=', $today)
            ->whereDate('end_dt', '>=', $today)
            ->when(
                $accessibleDepartmentIds !== null,
                static fn ($q) => $q->whereIn('dept_id', $accessibleDepartmentIds),
            )
            ->get();

        $departmentUtilization = [];
        foreach ($activeBudgets as $budget) {
            $summary = $this->budgetGuard->summarizeBudget($budget);
            $departmentUtilization[] = [
                'dept_code' => $budget->department !== null ? $budget->department->code : '-',
                'dept_name' => $budget->department !== null ? $budget->department->name : '-',
                'allocated' => $summary['allocated'],
                'committed' => $summary['committed'],
                'spent' => $summary['spent'],
                'available' => $summary['available'],
                'utilization_percent' => $summary['utilization_percent'],
            ];
        }

        usort(
            $departmentUtilization,
            static fn (array $a, array $b): int => $b['utilization_percent'] <=> $a['utilization_percent'],
        );

        return [
            'monthly_spend' => array_values($monthBuckets),
            'department_utilization' => $departmentUtilization,
            'top_vendors' => $topVendors,
            'match_breakdown' => $matchBreakdown,
            'payment_breakdown' => $paymentBreakdown,
        ];
    }
}
