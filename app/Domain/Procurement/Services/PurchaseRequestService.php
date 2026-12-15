<?php

namespace App\Domain\Procurement\Services;

use App\Domain\Budget\Exceptions\OverBudgetException;
use App\Domain\Budget\Services\BudgetGuardService;
use App\Enums\PurchaseRequestStatus;
use App\Enums\PurchaseType;
use App\Models\ApprovalStep;
use App\Models\Department;
use App\Models\MagicActionToken;
use App\Models\Organization;
use App\Models\PurchaseRequest;
use App\Models\PurchaseRequestItem;
use App\Models\User;
use App\Support\AuditLogger;
use App\Support\SequenceService;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class PurchaseRequestService
{
    public function __construct(
        private readonly SequenceService $sequenceService,
        private readonly BudgetGuardService $budgetGuard,
        private readonly ApprovalEngineService $approvalEngine,
        private readonly MagicLinkService $magicLinks,
        private readonly ApprovalNotificationService $notifications,
        private readonly PurchaseOrderService $purchaseOrders,
    ) {}

    /**
     * @param  array{
     *     department_id: int,
     *     vendor_id?: int|null,
     *     buy_type: string,
     *     title: string,
     *     reason?: string|null,
     *     need_dt?: string|null,
     *     items: list<array{
     *         catalog_item_id?: int|null,
     *         item_name: string,
     *         desc?: string|null,
     *         unit: string,
     *         qty: float,
     *         unit_price: float
     *     }>
     * }  $payload
     *
     * @throws OverBudgetException
     */
    public function create(
        Organization $organization,
        User $requester,
        array $payload,
        bool $submitNow = false,
    ): PurchaseRequest {
        $totals = $this->calculateTotals($payload['items'], (float) $organization->tax_pct);

        $purchaseRequest = DB::transaction(function () use ($organization, $requester, $payload, $totals): PurchaseRequest {
            $prNumber = $this->sequenceService->nextPrNumber($organization);

            $pr = PurchaseRequest::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'pr_no' => $prNumber,
                'req_uid' => $requester->id,
                'dept_id' => $payload['department_id'],
                'vendor_id' => $payload['vendor_id'] ?? null,
                'buy_type' => PurchaseType::from($payload['buy_type']),
                'title' => trim($payload['title']),
                'reason' => isset($payload['reason']) && trim($payload['reason']) !== ''
                    ? trim($payload['reason'])
                    : null,
                'need_dt' => $payload['need_dt'] ?? null,
                'currency' => $organization->currency,
                'subtotal' => $totals['subtotal'],
                'tax_pct' => $totals['tax_pct'],
                'tax_amt' => $totals['tax_amt'],
                'total_amt' => $totals['total_amt'],
                'status' => PurchaseRequestStatus::Draft,
                'over_bgt' => false,
            ]);

            $this->replaceItems($pr, $payload['items']);

            AuditLogger::record(
                event: 'pr.created',
                auditable: $pr,
                actor: $requester,
                newValues: [
                    'pr_no' => $pr->pr_no,
                    'dept_id' => $pr->dept_id,
                    'buy_type' => $pr->buy_type->value,
                    'total_amt' => (float) $pr->total_amt,
                ],
                orgId: $organization->id,
            );

            return $pr;
        });

        if ($submitNow) {
            return $this->submit($purchaseRequest, $organization, $requester);
        }

        return $purchaseRequest;
    }

    /**
     * @param  array{
     *     department_id: int,
     *     vendor_id?: int|null,
     *     buy_type: string,
     *     title: string,
     *     reason?: string|null,
     *     need_dt?: string|null,
     *     items: list<array{
     *         catalog_item_id?: int|null,
     *         item_name: string,
     *         desc?: string|null,
     *         unit: string,
     *         qty: float,
     *         unit_price: float
     *     }>
     * }  $payload
     *
     * @throws OverBudgetException
     * @throws InvalidArgumentException
     */
    public function updateDraft(
        PurchaseRequest $purchaseRequest,
        Organization $organization,
        User $actor,
        array $payload,
        bool $submitNow = false,
    ): PurchaseRequest {
        if ($purchaseRequest->status !== PurchaseRequestStatus::Draft) {
            throw new InvalidArgumentException('Only draft purchase requests can be edited.');
        }

        $totals = $this->calculateTotals($payload['items'], (float) $organization->tax_pct);

        $updated = DB::transaction(function () use ($purchaseRequest, $organization, $actor, $payload, $totals): PurchaseRequest {
            /** @var PurchaseRequest $locked */
            $locked = PurchaseRequest::forOrganization($organization->id)
                ->whereKey($purchaseRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== PurchaseRequestStatus::Draft) {
                throw new InvalidArgumentException('Only draft purchase requests can be edited.');
            }

            $oldTotal = (float) $locked->total_amt;

            $locked->update([
                'dept_id' => $payload['department_id'],
                'vendor_id' => $payload['vendor_id'] ?? null,
                'buy_type' => PurchaseType::from($payload['buy_type']),
                'title' => trim($payload['title']),
                'reason' => isset($payload['reason']) && trim($payload['reason']) !== ''
                    ? trim($payload['reason'])
                    : null,
                'need_dt' => $payload['need_dt'] ?? null,
                'subtotal' => $totals['subtotal'],
                'tax_pct' => $totals['tax_pct'],
                'tax_amt' => $totals['tax_amt'],
                'total_amt' => $totals['total_amt'],
            ]);

            $this->replaceItems($locked, $payload['items']);

            AuditLogger::record(
                event: 'pr.updated',
                auditable: $locked,
                actor: $actor,
                oldValues: ['total_amt' => $oldTotal],
                newValues: ['total_amt' => (float) $locked->total_amt],
                orgId: $organization->id,
            );

            return $locked;
        });

        if ($submitNow) {
            return $this->submit($updated, $organization, $actor);
        }

        return $updated;
    }

    /**
     * @throws OverBudgetException
     * @throws InvalidArgumentException
     */
    public function submit(
        PurchaseRequest $purchaseRequest,
        Organization $organization,
        User $actor,
    ): PurchaseRequest {
        /** @var array{pr: PurchaseRequest, firstStep: ApprovalStep|null, plainToken: string|null} $outcome */
        $outcome = DB::transaction(function () use ($purchaseRequest, $organization, $actor): array {
            /** @var PurchaseRequest $locked */
            $locked = PurchaseRequest::forOrganization($organization->id)
                ->whereKey($purchaseRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== PurchaseRequestStatus::Draft) {
                throw new InvalidArgumentException('Only draft purchase requests can be submitted.');
            }

            /** @var Department $department */
            $department = Department::forOrganization($organization->id)
                ->whereKey($locked->dept_id)
                ->firstOrFail();

            $requester = User::query()->findOrFail($locked->req_uid);

            $budgetCheck = $this->budgetGuard->evaluateForSubmission(
                organization: $organization,
                department: $department,
                requestedAmount: (float) $locked->total_amt,
                targetDate: now(),
                lockForUpdate: true,
                excludePrId: $locked->id,
                enforceBlock: true,
            );

            $approverIds = $this->approvalEngine->resolveApproverIds(
                organization: $organization,
                department: $department,
                totalAmount: (float) $locked->total_amt,
                requester: $requester,
            );

            ApprovalStep::forOrganization($organization->id)
                ->where('pr_id', $locked->id)
                ->delete();

            if ($approverIds === []) {
                $locked->update([
                    'status' => PurchaseRequestStatus::Approved,
                    'over_bgt' => $budgetCheck->isOverBudget,
                    'submit_at' => now(),
                    'aprv_at' => now(),
                ]);

                AuditLogger::record(
                    event: 'pr.auto_approved',
                    auditable: $locked,
                    actor: $actor,
                    newValues: [
                        'pr_no' => $locked->pr_no,
                        'total_amt' => (float) $locked->total_amt,
                        'over_bgt' => $budgetCheck->isOverBudget,
                    ],
                    orgId: $organization->id,
                );

                return [
                    'pr' => $locked,
                    'firstStep' => null,
                    'plainToken' => null,
                ];
            }

            $locked->update([
                'status' => PurchaseRequestStatus::PendingApproval,
                'over_bgt' => $budgetCheck->isOverBudget,
                'submit_at' => now(),
            ]);

            $firstStep = null;
            foreach ($approverIds as $index => $approverId) {
                $step = ApprovalStep::withoutTenantScope()->create([
                    'org_id' => $organization->id,
                    'pr_id' => $locked->id,
                    'step_no' => $index + 1,
                    'aprv_uid' => $approverId,
                    'status' => 'pending',
                ]);

                if ($index === 0) {
                    $firstStep = $step;
                }
            }

            $plainToken = $firstStep !== null
                ? $this->magicLinks->issueForApprovalStep($firstStep, $organization)
                : null;

            AuditLogger::record(
                event: 'pr.submitted',
                auditable: $locked,
                actor: $actor,
                newValues: [
                    'pr_no' => $locked->pr_no,
                    'total_amt' => (float) $locked->total_amt,
                    'over_bgt' => $budgetCheck->isOverBudget,
                    'steps_count' => count($approverIds),
                ],
                orgId: $organization->id,
            );

            return [
                'pr' => $locked,
                'firstStep' => $firstStep,
                'plainToken' => $plainToken,
            ];
        });

        if ($outcome['firstStep'] !== null && $outcome['plainToken'] !== null) {
            $approver = User::query()->find($outcome['firstStep']->aprv_uid);
            if ($approver !== null) {
                $this->notifications->dispatchForStep(
                    organization: $organization,
                    purchaseRequest: $outcome['pr'],
                    step: $outcome['firstStep'],
                    approver: $approver,
                    plainToken: $outcome['plainToken'],
                );
            }
        } elseif ($outcome['pr']->status === PurchaseRequestStatus::Approved && $outcome['pr']->vendor_id !== null) {
            $this->purchaseOrders->issueFromApprovedPr($outcome['pr'], $organization, $actor);

            return $outcome['pr']->fresh() ?? $outcome['pr'];
        }

        return $outcome['pr'];
    }

    /**
     * @throws InvalidArgumentException
     */
    public function decide(
        ApprovalStep $step,
        User $actor,
        string $decision,
        ?string $note,
        string $via,
        ?string $ipAddress = null,
        ?MagicActionToken $magicToken = null,
    ): PurchaseRequest {
        if (! in_array($decision, ['approve', 'reject'], true)) {
            throw new InvalidArgumentException('Invalid approval decision.');
        }

        $cleanNote = $note !== null ? trim($note) : null;
        if ($decision === 'reject' && ($cleanNote === null || $cleanNote === '')) {
            throw new InvalidArgumentException('Rejection reason is required.');
        }

        /** @var array{pr: PurchaseRequest, org: Organization, nextStep: ApprovalStep|null, nextToken: string|null} $outcome */
        $outcome = DB::transaction(function () use ($step, $actor, $decision, $cleanNote, $via, $ipAddress, $magicToken): array {
            /** @var ApprovalStep $lockedStep */
            $lockedStep = ApprovalStep::withoutTenantScope()
                ->whereKey($step->id)
                ->lockForUpdate()
                ->firstOrFail();

            /** @var PurchaseRequest $lockedPr */
            $lockedPr = PurchaseRequest::withoutTenantScope()
                ->whereKey($lockedStep->pr_id)
                ->lockForUpdate()
                ->firstOrFail();

            /** @var Organization $organization */
            $organization = Organization::query()->findOrFail($lockedPr->org_id);

            if ($lockedPr->status !== PurchaseRequestStatus::PendingApproval) {
                throw new InvalidArgumentException('Purchase request is no longer awaiting approval.');
            }

            if ($lockedStep->aprv_uid !== $actor->id) {
                throw new InvalidArgumentException('You are not authorized to decide this approval step.');
            }

            $activeStep = ApprovalStep::forOrganization($organization->id)
                ->where('pr_id', $lockedPr->id)
                ->where('status', 'pending')
                ->orderBy('step_no')
                ->first();

            if ($activeStep === null || $activeStep->id !== $lockedStep->id) {
                throw new InvalidArgumentException('This approval step is not currently active.');
            }

            if ($magicToken !== null) {
                /** @var MagicActionToken $lockedToken */
                $lockedToken = MagicActionToken::withoutTenantScope()
                    ->whereKey($magicToken->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($lockedToken->isUsed() || $lockedToken->isExpired()) {
                    throw new InvalidArgumentException('Magic approval link has already been used or expired.');
                }

                $lockedToken->update(['used_at' => now()]);
            } else {
                MagicActionToken::forOrganization($organization->id)
                    ->where('act_type', MagicLinkService::ACTION_APPROVE_PR)
                    ->where('tgt_type', ApprovalStep::class)
                    ->where('tgt_id', $lockedStep->id)
                    ->whereNull('used_at')
                    ->update(['used_at' => now()]);
            }

            $this->notifications->forgetDevApprovalUrl($lockedStep->id);

            if ($decision === 'reject') {
                $lockedStep->update([
                    'status' => 'rejected',
                    'note' => $cleanNote,
                    'decided_at' => now(),
                    'via' => $via,
                    'ip_addr' => $ipAddress,
                ]);

                ApprovalStep::forOrganization($organization->id)
                    ->where('pr_id', $lockedPr->id)
                    ->where('status', 'pending')
                    ->update(['status' => 'skipped']);

                $lockedPr->update([
                    'status' => PurchaseRequestStatus::Rejected,
                    'rej_at' => now(),
                    'rej_note' => $cleanNote,
                ]);

                $this->magicLinks->invalidateForPurchaseRequest($lockedPr);

                AuditLogger::record(
                    event: 'pr.rejected',
                    auditable: $lockedPr,
                    actor: $actor,
                    oldValues: ['status' => PurchaseRequestStatus::PendingApproval->value],
                    newValues: [
                        'status' => PurchaseRequestStatus::Rejected->value,
                        'step_no' => $lockedStep->step_no,
                        'via' => $via,
                        'note' => $cleanNote,
                    ],
                    orgId: $organization->id,
                    ipAddress: $ipAddress,
                );

                return [
                    'pr' => $lockedPr,
                    'org' => $organization,
                    'nextStep' => null,
                    'nextToken' => null,
                ];
            }

            $lockedStep->update([
                'status' => 'approved',
                'note' => $cleanNote !== '' ? $cleanNote : null,
                'decided_at' => now(),
                'via' => $via,
                'ip_addr' => $ipAddress,
            ]);

            $nextStep = ApprovalStep::forOrganization($organization->id)
                ->where('pr_id', $lockedPr->id)
                ->where('status', 'pending')
                ->orderBy('step_no')
                ->first();

            $nextToken = null;

            if ($nextStep !== null) {
                $nextToken = $this->magicLinks->issueForApprovalStep($nextStep, $organization);
            } else {
                $lockedPr->update([
                    'status' => PurchaseRequestStatus::Approved,
                    'aprv_at' => now(),
                ]);
            }

            AuditLogger::record(
                event: $nextStep === null ? 'pr.approved' : 'pr.step_approved',
                auditable: $lockedPr,
                actor: $actor,
                newValues: [
                    'step_no' => $lockedStep->step_no,
                    'status' => $lockedPr->status->value,
                    'via' => $via,
                ],
                orgId: $organization->id,
                ipAddress: $ipAddress,
            );

            return [
                'pr' => $lockedPr,
                'org' => $organization,
                'nextStep' => $nextStep,
                'nextToken' => $nextToken,
            ];
        });

        if ($outcome['nextStep'] !== null && $outcome['nextToken'] !== null) {
            $nextApprover = User::query()->find($outcome['nextStep']->aprv_uid);
            if ($nextApprover !== null) {
                $this->notifications->dispatchForStep(
                    organization: $outcome['org'],
                    purchaseRequest: $outcome['pr'],
                    step: $outcome['nextStep'],
                    approver: $nextApprover,
                    plainToken: $outcome['nextToken'],
                );
            }
        } elseif ($outcome['pr']->status === PurchaseRequestStatus::Approved && $outcome['pr']->vendor_id !== null) {
            $this->purchaseOrders->issueFromApprovedPr($outcome['pr'], $outcome['org'], $actor);

            return $outcome['pr']->fresh() ?? $outcome['pr'];
        }

        return $outcome['pr'];
    }

    /**
     * @throws InvalidArgumentException
     */
    public function duplicateFromRejected(
        PurchaseRequest $source,
        Organization $organization,
        User $actor,
    ): PurchaseRequest {
        if ($source->status !== PurchaseRequestStatus::Rejected) {
            throw new InvalidArgumentException('Only rejected purchase requests can be duplicated for revision.');
        }

        $source->loadMissing('items');

        /** @var list<array{catalog_item_id?: int|null, item_name: string, desc?: string|null, unit: string, qty: float, unit_price: float}> $copiedItems */
        $copiedItems = [];
        foreach ($source->items as $item) {
            $copiedItems[] = [
                'catalog_item_id' => $item->item_id,
                'item_name' => $item->item_name,
                'desc' => $item->desc,
                'unit' => $item->unit,
                'qty' => (float) $item->qty,
                'unit_price' => (float) $item->unit_price,
            ];
        }

        $duplicated = $this->create(
            organization: $organization,
            requester: $actor,
            payload: [
                'department_id' => $source->dept_id,
                'vendor_id' => $source->vendor_id,
                'buy_type' => $source->buy_type->value,
                'title' => $source->title,
                'reason' => $source->reason,
                'need_dt' => $source->need_dt?->toDateString(),
                'items' => $copiedItems,
            ],
            submitNow: false,
        );

        AuditLogger::record(
            event: 'pr.duplicated',
            auditable: $duplicated,
            actor: $actor,
            oldValues: ['source_pr_no' => $source->pr_no],
            newValues: ['pr_no' => $duplicated->pr_no],
            orgId: $organization->id,
        );

        return $duplicated;
    }

    /**
     * @throws InvalidArgumentException
     */
    public function cancel(
        PurchaseRequest $purchaseRequest,
        Organization $organization,
        User $actor,
    ): PurchaseRequest {
        return DB::transaction(function () use ($purchaseRequest, $organization, $actor): PurchaseRequest {
            /** @var PurchaseRequest $locked */
            $locked = PurchaseRequest::forOrganization($organization->id)
                ->whereKey($purchaseRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! in_array($locked->status, [PurchaseRequestStatus::Draft, PurchaseRequestStatus::PendingApproval], true)) {
                throw new InvalidArgumentException('Only draft or pending purchase requests can be cancelled.');
            }

            $oldStatus = $locked->status->value;

            $locked->update([
                'status' => PurchaseRequestStatus::Cancelled,
            ]);

            ApprovalStep::forOrganization($organization->id)
                ->where('pr_id', $locked->id)
                ->where('status', 'pending')
                ->update(['status' => 'skipped']);

            $this->magicLinks->invalidateForPurchaseRequest($locked);

            AuditLogger::record(
                event: 'pr.cancelled',
                auditable: $locked,
                actor: $actor,
                oldValues: ['status' => $oldStatus],
                newValues: ['status' => PurchaseRequestStatus::Cancelled->value],
                orgId: $organization->id,
            );

            return $locked;
        });
    }

    /**
     * @param  list<array{qty: float, unit_price: float}>  $items
     * @return array{subtotal: float, tax_pct: float, tax_amt: float, total_amt: float}
     */
    private function calculateTotals(array $items, float $taxPercent): array
    {
        $subtotal = 0.0;
        foreach ($items as $item) {
            $subtotal += round($item['qty'] * $item['unit_price'], 2);
        }

        $subtotal = round($subtotal, 2);
        $taxPct = round(max(0.0, $taxPercent), 2);
        $taxAmount = round($subtotal * ($taxPct / 100), 2);
        $totalAmount = round($subtotal + $taxAmount, 2);

        return [
            'subtotal' => $subtotal,
            'tax_pct' => $taxPct,
            'tax_amt' => $taxAmount,
            'total_amt' => $totalAmount,
        ];
    }

    /**
     * @param  list<array{
     *     catalog_item_id?: int|null,
     *     item_name: string,
     *     desc?: string|null,
     *     unit: string,
     *     qty: float,
     *     unit_price: float
     * }>  $items
     */
    private function replaceItems(PurchaseRequest $purchaseRequest, array $items): void
    {
        PurchaseRequestItem::query()->where('pr_id', $purchaseRequest->id)->delete();

        foreach ($items as $item) {
            $qty = round($item['qty'], 4);
            $unitPrice = round($item['unit_price'], 2);
            $lineTotal = round($qty * $unitPrice, 2);

            PurchaseRequestItem::query()->create([
                'pr_id' => $purchaseRequest->id,
                'item_id' => $item['catalog_item_id'] ?? null,
                'item_name' => trim($item['item_name']),
                'desc' => isset($item['desc']) && trim($item['desc']) !== ''
                    ? trim($item['desc'])
                    : null,
                'unit' => trim($item['unit']),
                'qty' => $qty,
                'unit_price' => $unitPrice,
                'line_total' => $lineTotal,
            ]);
        }
    }
}
