<?php

namespace App\Domain\Budget\Services;

use App\Domain\Budget\DTOs\BudgetCheckResult;
use App\Domain\Budget\Exceptions\OverBudgetException;
use App\Enums\InvoiceMatchStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Models\Budget;
use App\Models\Department;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\PurchaseRequest;
use App\Models\VendorInvoice;
use Illuminate\Support\Carbon;

class BudgetGuardService
{
    /**
     * @return array{allocated: float, committed: float, spent: float, available: float, utilization_percent: float}
     */
    public function summarizeBudget(Budget $budget, ?int $excludePrId = null): array
    {
        $periodStart = $budget->start_dt->copy()->startOfDay();
        $periodEnd = $budget->end_dt->copy()->endOfDay();

        $pendingPrQuery = PurchaseRequest::forOrganization($budget->org_id)
            ->where('dept_id', $budget->dept_id)
            ->whereIn('status', [
                PurchaseRequestStatus::PendingApproval,
                PurchaseRequestStatus::Approved,
            ])
            ->whereBetween('submit_at', [$periodStart, $periodEnd]);

        if ($excludePrId !== null) {
            $pendingPrQuery->where('id', '!=', $excludePrId);
        }

        $prCommitted = (float) $pendingPrQuery->sum('total_amt');

        $purchaseOrders = PurchaseOrder::forOrganization($budget->org_id)
            ->where('dept_id', $budget->dept_id)
            ->where('status', '!=', PurchaseOrderStatus::Cancelled)
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->get(['id', 'total_amt']);

        $poIds = $purchaseOrders->pluck('id')->all();

        $matchedByPo = [];
        if ($poIds !== []) {
            $invoices = VendorInvoice::forOrganization($budget->org_id)
                ->whereIn('po_id', $poIds)
                ->whereIn('match_stat', [
                    InvoiceMatchStatus::Matched,
                    InvoiceMatchStatus::OverrideApproved,
                ])
                ->get(['po_id', 'total_amt']);

            foreach ($invoices as $invoice) {
                $poId = $invoice->po_id;
                $matchedByPo[$poId] = ($matchedByPo[$poId] ?? 0.0) + (float) $invoice->total_amt;
            }
        }

        $poCommitted = 0.0;
        $spent = 0.0;

        foreach ($purchaseOrders as $po) {
            $poTotal = (float) $po->total_amt;
            $poMatched = $matchedByPo[$po->id] ?? 0.0;
            $spent += $poMatched;
            $poCommitted += max(0.0, $poTotal - $poMatched);
        }

        $allocated = round((float) $budget->alloc_amt, 2);
        $committed = round($prCommitted + $poCommitted, 2);
        $spent = round($spent, 2);
        $available = round($allocated - $committed - $spent, 2);
        $utilization = $allocated > 0.0
            ? round((($committed + $spent) / $allocated) * 100, 1)
            : 0.0;

        return [
            'allocated' => $allocated,
            'committed' => $committed,
            'spent' => $spent,
            'available' => $available,
            'utilization_percent' => $utilization,
        ];
    }

    /**
     * @throws OverBudgetException
     */
    public function evaluateForSubmission(
        Organization $organization,
        Department $department,
        float $requestedAmount,
        ?Carbon $targetDate = null,
        bool $lockForUpdate = false,
        ?int $excludePrId = null,
        bool $enforceBlock = true,
    ): BudgetCheckResult {
        $date = ($targetDate ?? now())->toDateString();

        $budgetQuery = Budget::forOrganization($organization->id)
            ->where('dept_id', $department->id)
            ->whereDate('start_dt', '<=', $date)
            ->whereDate('end_dt', '>=', $date)
            ->orderByDesc('start_dt');

        if ($lockForUpdate) {
            $budgetQuery->lockForUpdate();
        }

        $budget = $budgetQuery->first();

        if (! $budget) {
            return new BudgetCheckResult(
                hasBudget: false,
                budgetId: null,
                currency: $organization->currency,
                allocated: 0.0,
                committed: 0.0,
                spent: 0.0,
                available: 0.0,
                requestedAmount: round($requestedAmount, 2),
                remainingAfter: 0.0,
                isOverBudget: false,
                shouldBlock: false,
            );
        }

        $summary = $this->summarizeBudget($budget, $excludePrId);
        $remainingAfter = round($summary['available'] - $requestedAmount, 2);
        $isOverBudget = $remainingAfter < 0.0;
        $shouldBlock = $isOverBudget && $organization->budget_mode === 'block';

        $result = new BudgetCheckResult(
            hasBudget: true,
            budgetId: $budget->id,
            currency: $budget->currency,
            allocated: $summary['allocated'],
            committed: $summary['committed'],
            spent: $summary['spent'],
            available: $summary['available'],
            requestedAmount: round($requestedAmount, 2),
            remainingAfter: $remainingAfter,
            isOverBudget: $isOverBudget,
            shouldBlock: $shouldBlock,
        );

        if ($enforceBlock && $shouldBlock) {
            throw new OverBudgetException(
                $result,
                __('app.budgets.over_budget_blocked', [
                    'available' => number_format($result->available, 2),
                ])
            );
        }

        return $result;
    }
}
