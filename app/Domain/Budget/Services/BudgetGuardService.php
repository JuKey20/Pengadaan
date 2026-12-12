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
     * Compute real-time utilization snapshot for a specific budget row.
     *
     * @return array{allocated: float, committed: float, spent: float, available: float, utilization_percent: float}
     */
    public function summarizeBudget(Budget $budget, ?int $excludePrId = null): array
    {
        $periodStart = $budget->period_start->copy()->startOfDay();
        $periodEnd = $budget->period_end->copy()->endOfDay();

        $pendingPrQuery = PurchaseRequest::forOrganization($budget->organization_id)
            ->where('department_id', $budget->department_id)
            ->whereIn('status', [
                PurchaseRequestStatus::PendingApproval,
                PurchaseRequestStatus::Approved,
            ])
            ->whereBetween('submitted_at', [$periodStart, $periodEnd]);

        if ($excludePrId !== null) {
            $pendingPrQuery->where('id', '!=', $excludePrId);
        }

        $prCommitted = (float) $pendingPrQuery->sum('total_amount');

        $purchaseOrders = PurchaseOrder::forOrganization($budget->organization_id)
            ->where('department_id', $budget->department_id)
            ->where('status', '!=', PurchaseOrderStatus::Cancelled)
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->get(['id', 'total_amount']);

        $poIds = $purchaseOrders->pluck('id')->all();

        $matchedByPo = [];
        if ($poIds !== []) {
            $invoices = VendorInvoice::forOrganization($budget->organization_id)
                ->whereIn('purchase_order_id', $poIds)
                ->whereIn('match_status', [
                    InvoiceMatchStatus::Matched,
                    InvoiceMatchStatus::OverrideApproved,
                ])
                ->get(['purchase_order_id', 'total_amount']);

            foreach ($invoices as $invoice) {
                $poId = $invoice->purchase_order_id;
                $matchedByPo[$poId] = ($matchedByPo[$poId] ?? 0.0) + (float) $invoice->total_amount;
            }
        }

        $poCommitted = 0.0;
        $spent = 0.0;

        foreach ($purchaseOrders as $po) {
            $poTotal = (float) $po->total_amount;
            $poMatched = $matchedByPo[$po->id] ?? 0.0;
            $spent += $poMatched;
            $poCommitted += max(0.0, $poTotal - $poMatched);
        }

        $allocated = round((float) $budget->allocated_amount, 2);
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
     * Check (and optionally row-lock) department budget before submitting a PR.
     *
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
            ->where('department_id', $department->id)
            ->whereDate('period_start', '<=', $date)
            ->whereDate('period_end', '>=', $date)
            ->orderByDesc('period_start');

        if ($lockForUpdate) {
            $budgetQuery->lockForUpdate();
        }

        $budget = $budgetQuery->first();

        if (! $budget) {
            return new BudgetCheckResult(
                hasBudget: false,
                budgetId: null,
                currency: $organization->default_currency,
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
        $shouldBlock = $isOverBudget && $organization->budget_enforcement_mode === 'block';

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
