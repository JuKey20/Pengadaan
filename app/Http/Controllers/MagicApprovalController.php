<?php

namespace App\Http\Controllers;

use App\Domain\Budget\Services\BudgetGuardService;
use App\Domain\Procurement\Services\MagicLinkService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\PurchaseRequestStatus;
use App\Http\Requests\DecideApprovalRequest;
use App\Models\ApprovalStep;
use App\Models\Organization;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class MagicApprovalController extends Controller
{
    public function __construct(
        private readonly MagicLinkService $magicLinks,
        private readonly PurchaseRequestService $purchaseRequests,
        private readonly BudgetGuardService $budgetGuard,
    ) {}

    public function show(string $token): Response
    {
        $magicToken = $this->magicLinks->resolveApprovalToken($token);

        if ($magicToken === null) {
            return Inertia::render('public/magic-approval', [
                'state' => 'invalid',
                'token' => $token,
                'summary' => null,
            ]);
        }

        $step = ApprovalStep::withoutTenantScope()
            ->with(['approver:id,name'])
            ->find($magicToken->tgt_id);

        if ($step === null) {
            return Inertia::render('public/magic-approval', [
                'state' => 'invalid',
                'token' => $token,
                'summary' => null,
            ]);
        }

        $purchaseRequest = PurchaseRequest::withoutTenantScope()
            ->with([
                'department:id,code,name',
                'requester:id,name',
                'suggestedVendor:id,name',
                'items',
                'approvalSteps' => static fn ($q) => $q->withoutTenantScope()->with('approver:id,name')->orderBy('step_no'),
            ])
            ->find($step->pr_id);

        $organization = Organization::query()->find($magicToken->org_id);

        if ($purchaseRequest === null || $organization === null) {
            return Inertia::render('public/magic-approval', [
                'state' => 'invalid',
                'token' => $token,
                'summary' => null,
            ]);
        }

        $state = 'valid';
        if ($magicToken->isUsed() || $step->status !== 'pending' || $purchaseRequest->status !== PurchaseRequestStatus::PendingApproval) {
            $state = 'used';
        } elseif ($magicToken->isExpired()) {
            $state = 'expired';
        }

        $budgetSummary = null;
        if ($purchaseRequest->department !== null) {
            $check = $this->budgetGuard->evaluateForSubmission(
                organization: $organization,
                department: $purchaseRequest->department,
                requestedAmount: (float) $purchaseRequest->total_amt,
                targetDate: $purchaseRequest->submit_at ?? now(),
                lockForUpdate: false,
                excludePrId: $purchaseRequest->id,
                enforceBlock: false,
            );

            $budgetSummary = [
                'has_budget' => $check->hasBudget,
                'currency' => $check->currency,
                'allocated' => $check->allocated,
                'available' => $check->available,
                'remaining_after' => $check->remainingAfter,
                'is_over_budget' => $check->isOverBudget,
            ];
        }

        return Inertia::render('public/magic-approval', [
            'state' => $state,
            'token' => $token,
            'summary' => [
                'organization_name' => $organization->name,
                'approver_name' => $step->approver !== null ? $step->approver->name : 'Approver',
                'step_no' => $step->step_no,
                'step_status' => $step->status,
                'pr_no' => $purchaseRequest->pr_no,
                'title' => $purchaseRequest->title,
                'reason' => $purchaseRequest->reason,
                'buy_type' => $purchaseRequest->buy_type->value,
                'need_dt' => $purchaseRequest->need_dt?->toDateString(),
                'department' => $purchaseRequest->department?->name,
                'requester' => $purchaseRequest->requester?->name,
                'vendor' => $purchaseRequest->suggestedVendor?->name,
                'currency' => $purchaseRequest->currency,
                'subtotal' => (float) $purchaseRequest->subtotal,
                'tax_pct' => (float) $purchaseRequest->tax_pct,
                'tax_amt' => (float) $purchaseRequest->tax_amt,
                'total_amt' => (float) $purchaseRequest->total_amt,
                'status' => $purchaseRequest->status->value,
                'over_bgt' => $purchaseRequest->over_bgt,
                'rej_note' => $purchaseRequest->rej_note,
                'budget' => $budgetSummary,
                'items' => $purchaseRequest->items->map(static fn ($item): array => [
                    'id' => $item->id,
                    'item_name' => $item->item_name,
                    'unit' => $item->unit,
                    'qty' => (float) $item->qty,
                    'unit_price' => (float) $item->unit_price,
                    'line_total' => (float) $item->line_total,
                ])->all(),
            ],
        ]);
    }

    public function decide(DecideApprovalRequest $request, string $token): RedirectResponse
    {
        $magicToken = $this->magicLinks->resolveApprovalToken($token);
        if ($magicToken === null || $magicToken->isUsed() || $magicToken->isExpired()) {
            return to_route('magic-approval.show', ['token' => $token]);
        }

        $step = ApprovalStep::withoutTenantScope()->find($magicToken->tgt_id);
        if ($step === null) {
            return to_route('magic-approval.show', ['token' => $token]);
        }

        $approver = User::query()->find($step->aprv_uid);
        if ($approver === null) {
            return to_route('magic-approval.show', ['token' => $token]);
        }

        $decision = $request->string('decision')->value();
        $note = $request->string('note')->trim()->value();

        try {
            $this->purchaseRequests->decide(
                step: $step,
                actor: $approver,
                decision: $decision,
                note: $note !== '' ? $note : null,
                via: 'magic_link',
                ipAddress: $request->ip(),
                magicToken: $magicToken,
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return to_route('magic-approval.show', ['token' => $token])
            ->with(
                'success',
                $decision === 'approve' ? __('app.approvals.approved_success') : __('app.approvals.rejected_success'),
            );
    }
}
