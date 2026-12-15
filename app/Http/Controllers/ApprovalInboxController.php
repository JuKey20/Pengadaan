<?php

namespace App\Http\Controllers;

use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\PurchaseRequestStatus;
use App\Http\Requests\DecideApprovalRequest;
use App\Models\ApprovalStep;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class ApprovalInboxController extends Controller
{
    public function __construct(
        private readonly PurchaseRequestService $purchaseRequests,
    ) {}

    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $pendingSteps = ApprovalStep::query()
            ->with([
                'purchaseRequest.department:id,code,name',
                'purchaseRequest.requester:id,name',
                'purchaseRequest.items:id,pr_id,item_name,unit,qty,unit_price,line_total',
            ])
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
            ->orderBy('created_at')
            ->get()
            ->map(static function (ApprovalStep $step): array {
                $pr = $step->purchaseRequest;

                return [
                    'step_id' => $step->id,
                    'step_no' => $step->step_no,
                    'pr_ulid' => $pr !== null ? $pr->ulid : '',
                    'pr_no' => $pr !== null ? $pr->pr_no : '',
                    'title' => $pr !== null ? $pr->title : '',
                    'reason' => $pr?->reason,
                    'buy_type' => $pr !== null ? $pr->buy_type->value : 'goods',
                    'department' => $pr?->department?->name,
                    'requester' => $pr?->requester?->name,
                    'currency' => $pr !== null ? $pr->currency : 'IDR',
                    'total_amt' => $pr !== null ? (float) $pr->total_amt : 0.0,
                    'over_bgt' => $pr !== null ? $pr->over_bgt : false,
                    'submit_at' => $pr?->submit_at?->toIso8601String(),
                    'items' => $pr !== null
                        ? $pr->items->map(static fn ($item): array => [
                            'id' => $item->id,
                            'item_name' => $item->item_name,
                            'unit' => $item->unit,
                            'qty' => (float) $item->qty,
                            'line_total' => (float) $item->line_total,
                        ])->all()
                        : [],
                ];
            })
            ->all();

        $recentHistory = ApprovalStep::query()
            ->with([
                'purchaseRequest.department:id,code,name',
                'purchaseRequest.requester:id,name',
            ])
            ->where('aprv_uid', $user->id)
            ->whereIn('status', ['approved', 'rejected'])
            ->latest('decided_at')
            ->limit(20)
            ->get()
            ->map(static function (ApprovalStep $step): array {
                $pr = $step->purchaseRequest;

                return [
                    'step_id' => $step->id,
                    'step_no' => $step->step_no,
                    'status' => $step->status,
                    'note' => $step->note,
                    'via' => $step->via,
                    'decided_at' => $step->decided_at?->toIso8601String(),
                    'pr_ulid' => $pr !== null ? $pr->ulid : '',
                    'pr_no' => $pr !== null ? $pr->pr_no : '',
                    'title' => $pr !== null ? $pr->title : '',
                    'department' => $pr?->department?->name,
                    'requester' => $pr?->requester?->name,
                    'currency' => $pr !== null ? $pr->currency : 'IDR',
                    'total_amt' => $pr !== null ? (float) $pr->total_amt : 0.0,
                ];
            })
            ->all();

        return Inertia::render('approvals/index', [
            'pendingSteps' => $pendingSteps,
            'recentHistory' => $recentHistory,
        ]);
    }

    public function decide(
        DecideApprovalRequest $request,
        ApprovalStep $approvalStep,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);
        abort_if($approvalStep->org_id !== $organization->id || $approvalStep->aprv_uid !== $user->id, 403);

        $decision = $request->string('decision')->value();
        $note = $request->string('note')->trim()->value();

        try {
            $this->purchaseRequests->decide(
                step: $approvalStep,
                actor: $user,
                decision: $decision,
                note: $note !== '' ? $note : null,
                via: 'in_app',
                ipAddress: $request->ip(),
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with(
            'success',
            $decision === 'approve' ? __('app.approvals.approved_success') : __('app.approvals.rejected_success'),
        );
    }
}
