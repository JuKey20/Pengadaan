<?php

namespace App\Http\Controllers;

use App\Domain\Budget\Exceptions\OverBudgetException;
use App\Domain\Budget\Services\BudgetGuardService;
use App\Domain\Procurement\Services\ApprovalNotificationService;
use App\Domain\Procurement\Services\MagicLinkService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\PurchaseRequestStatus;
use App\Http\Requests\StorePurchaseRequestRequest;
use App\Models\ApprovalStep;
use App\Models\CatalogItem;
use App\Models\Department;
use App\Models\Organization;
use App\Models\PurchaseRequest;
use App\Models\User;
use App\Models\Vendor;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class PurchaseRequestController extends Controller
{
    public function __construct(
        private readonly PurchaseRequestService $purchaseRequests,
        private readonly BudgetGuardService $budgetGuard,
        private readonly MagicLinkService $magicLinks,
        private readonly ApprovalNotificationService $notifications,
    ) {}

    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $accessibleDepartmentIds = $user->accessibleDepartmentIds($organization);
        $statusFilter = $request->string('status')->trim()->value();
        $buyTypeFilter = $request->string('buy_type')->trim()->value();
        $search = $request->string('q')->trim()->value();

        $query = PurchaseRequest::query()
            ->with([
                'department:id,code,name',
                'requester:id,name',
                'suggestedVendor:id,code,name',
                'approvalSteps.approver:id,name',
            ]);

        if ($accessibleDepartmentIds !== null) {
            $query->where(static function ($scoped) use ($accessibleDepartmentIds, $user): void {
                $scoped->whereIn('dept_id', $accessibleDepartmentIds)
                    ->orWhere('req_uid', $user->id)
                    ->orWhereHas('approvalSteps', static fn ($stepQ) => $stepQ->where('aprv_uid', $user->id));
            });
        }

        if ($statusFilter !== '' && $statusFilter !== 'all') {
            $query->where('status', $statusFilter);
        }

        if ($buyTypeFilter !== '' && in_array($buyTypeFilter, ['goods', 'service'], true)) {
            $query->where('buy_type', $buyTypeFilter);
        }

        if ($search !== '') {
            $query->where(static function ($searchQuery) use ($search): void {
                $searchQuery->where('pr_no', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%");
            });
        }

        $requests = $query
            ->latest()
            ->limit(100)
            ->get()
            ->map(static function (PurchaseRequest $pr): array {
                $activeStep = $pr->approvalSteps->firstWhere('status', 'pending');

                return [
                    'ulid' => $pr->ulid,
                    'pr_no' => $pr->pr_no,
                    'title' => $pr->title,
                    'buy_type' => $pr->buy_type->value,
                    'department' => $pr->department ? [
                        'id' => $pr->department->id,
                        'code' => $pr->department->code,
                        'name' => $pr->department->name,
                    ] : null,
                    'requester' => $pr->requester?->name,
                    'vendor' => $pr->suggestedVendor?->name,
                    'currency' => $pr->currency,
                    'total_amt' => (float) $pr->total_amt,
                    'status' => $pr->status->value,
                    'over_bgt' => $pr->over_bgt,
                    'current_approver' => $activeStep?->approver?->name,
                    'created_at' => $pr->created_at?->toIso8601String(),
                ];
            })
            ->all();

        return Inertia::render('purchase-requests/index', [
            'purchaseRequests' => $requests,
            'filters' => [
                'status' => $statusFilter !== '' ? $statusFilter : 'all',
                'buy_type' => $buyTypeFilter !== '' ? $buyTypeFilter : 'all',
                'q' => $search,
            ],
        ]);
    }

    public function create(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        return Inertia::render('purchase-requests/form', [
            'mode' => 'create',
            'purchaseRequest' => null,
            ...$this->formReferenceData($user, $organization),
        ]);
    }

    public function store(StorePurchaseRequestRequest $request, TenantContext $tenantContext): RedirectResponse
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $payload = $request->toServicePayload();
        $this->ensureDepartmentAllowedForUser($payload['department_id'], $user, $organization);

        $submitNow = $request->boolean('submit_now');

        try {
            $pr = $this->purchaseRequests->create($organization, $user, $payload, $submitNow);
        } catch (OverBudgetException $exception) {
            return back()->withErrors(['department_id' => $exception->getMessage()])->withInput();
        }

        return to_route('purchase-requests.show', $pr)
            ->with('success', $submitNow ? __('app.pr.submitted') : __('app.pr.saved_draft'));
    }

    public function show(Request $request, PurchaseRequest $purchaseRequest, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $this->authorizeReadAccess($purchaseRequest, $user, $organization);

        $purchaseRequest->load([
            'department:id,code,name',
            'requester:id,name,email',
            'suggestedVendor:id,code,name',
            'items',
            'approvalSteps.approver:id,name,email',
            'purchaseOrder:id,ulid,pr_id,po_no,status',
        ]);

        $budgetImpact = null;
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

            $budgetImpact = [
                'has_budget' => $check->hasBudget,
                'currency' => $check->currency,
                'allocated' => $check->allocated,
                'committed' => $check->committed,
                'spent' => $check->spent,
                'available' => $check->available,
                'remaining_after' => $check->remainingAfter,
                'is_over_budget' => $check->isOverBudget,
                'utilization_percent' => $check->allocated > 0
                    ? round((($check->committed + $check->spent) / $check->allocated) * 100, 1)
                    : 0.0,
            ];
        }

        $activeStep = $purchaseRequest->status === PurchaseRequestStatus::PendingApproval
            ? $purchaseRequest->approvalSteps->firstWhere('status', 'pending')
            : null;

        $role = $tenantContext->role();
        $canManageOrg = $role !== null && $role->canManageOrganization();
        $isRequester = $purchaseRequest->req_uid === $user->id;
        $canDecideActiveStep = $activeStep !== null && $activeStep->aprv_uid === $user->id;

        $devApprovalUrl = null;
        if (
            app()->environment(['local', 'testing'])
            && $activeStep !== null
            && ($canDecideActiveStep || $canManageOrg)
        ) {
            $devApprovalUrl = $this->notifications->getDevApprovalUrl($activeStep->id);
        }

        return Inertia::render('purchase-requests/show', [
            'purchaseRequest' => [
                'ulid' => $purchaseRequest->ulid,
                'pr_no' => $purchaseRequest->pr_no,
                'title' => $purchaseRequest->title,
                'reason' => $purchaseRequest->reason,
                'buy_type' => $purchaseRequest->buy_type->value,
                'need_dt' => $purchaseRequest->need_dt?->toDateString(),
                'currency' => $purchaseRequest->currency,
                'subtotal' => (float) $purchaseRequest->subtotal,
                'tax_pct' => (float) $purchaseRequest->tax_pct,
                'tax_amt' => (float) $purchaseRequest->tax_amt,
                'total_amt' => (float) $purchaseRequest->total_amt,
                'status' => $purchaseRequest->status->value,
                'over_bgt' => $purchaseRequest->over_bgt,
                'submit_at' => $purchaseRequest->submit_at?->toIso8601String(),
                'aprv_at' => $purchaseRequest->aprv_at?->toIso8601String(),
                'rej_at' => $purchaseRequest->rej_at?->toIso8601String(),
                'rej_note' => $purchaseRequest->rej_note,
                'created_at' => $purchaseRequest->created_at?->toIso8601String(),
                'department' => $purchaseRequest->department ? [
                    'id' => $purchaseRequest->department->id,
                    'code' => $purchaseRequest->department->code,
                    'name' => $purchaseRequest->department->name,
                ] : null,
                'requester' => $purchaseRequest->requester ? [
                    'id' => $purchaseRequest->requester->id,
                    'name' => $purchaseRequest->requester->name,
                    'email' => $purchaseRequest->requester->email,
                ] : null,
                'vendor' => $purchaseRequest->suggestedVendor ? [
                    'id' => $purchaseRequest->suggestedVendor->id,
                    'code' => $purchaseRequest->suggestedVendor->code,
                    'name' => $purchaseRequest->suggestedVendor->name,
                ] : null,
                'purchase_order' => $purchaseRequest->purchaseOrder !== null ? [
                    'ulid' => $purchaseRequest->purchaseOrder->ulid,
                    'po_no' => $purchaseRequest->purchaseOrder->po_no,
                    'status' => $purchaseRequest->purchaseOrder->status->value,
                ] : null,
                'items' => $purchaseRequest->items->map(static fn ($item): array => [
                    'id' => $item->id,
                    'item_name' => $item->item_name,
                    'desc' => $item->desc,
                    'unit' => $item->unit,
                    'qty' => (float) $item->qty,
                    'unit_price' => (float) $item->unit_price,
                    'line_total' => (float) $item->line_total,
                ])->all(),
                'approval_steps' => $purchaseRequest->approvalSteps->map(static fn (ApprovalStep $step): array => [
                    'id' => $step->id,
                    'step_no' => $step->step_no,
                    'approver_id' => $step->aprv_uid,
                    'approver_name' => $step->approver !== null ? $step->approver->name : 'Approver',
                    'status' => $step->status,
                    'note' => $step->note,
                    'via' => $step->via,
                    'decided_at' => $step->decided_at?->toIso8601String(),
                    'is_active' => $activeStep !== null && $activeStep->id === $step->id,
                ])->all(),
            ],
            'budgetImpact' => $budgetImpact,
            'activeStepId' => $activeStep?->id,
            'devApprovalUrl' => $devApprovalUrl,
            'canShowDevMagicLink' => app()->environment(['local', 'testing']) && $activeStep !== null && ($canDecideActiveStep || $canManageOrg),
            'abilities' => [
                'can_edit' => $purchaseRequest->status === PurchaseRequestStatus::Draft && ($isRequester || $canManageOrg),
                'can_submit' => $purchaseRequest->status === PurchaseRequestStatus::Draft && ($isRequester || $canManageOrg),
                'can_cancel' => in_array($purchaseRequest->status, [PurchaseRequestStatus::Draft, PurchaseRequestStatus::PendingApproval], true)
                    && ($isRequester || $canManageOrg),
                'can_duplicate' => $purchaseRequest->status === PurchaseRequestStatus::Rejected && ($isRequester || $canManageOrg),
                'can_decide' => $canDecideActiveStep,
                'can_issue_po' => $purchaseRequest->status === PurchaseRequestStatus::Approved
                    && $purchaseRequest->purchaseOrder === null
                    && $role !== null
                    && $role->canManageFinance(),
            ],
        ]);
    }

    public function edit(Request $request, PurchaseRequest $purchaseRequest, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);
        abort_if($purchaseRequest->org_id !== $organization->id, 403);
        abort_if($purchaseRequest->status !== PurchaseRequestStatus::Draft, 403);
        abort_if($purchaseRequest->req_uid !== $user->id && ! $role->canManageOrganization(), 403);

        $purchaseRequest->load('items');

        return Inertia::render('purchase-requests/form', [
            'mode' => 'edit',
            'purchaseRequest' => [
                'ulid' => $purchaseRequest->ulid,
                'pr_no' => $purchaseRequest->pr_no,
                'department_id' => $purchaseRequest->dept_id,
                'vendor_id' => $purchaseRequest->vendor_id,
                'buy_type' => $purchaseRequest->buy_type->value,
                'title' => $purchaseRequest->title,
                'reason' => $purchaseRequest->reason ?? '',
                'need_dt' => $purchaseRequest->need_dt?->toDateString() ?? '',
                'items' => $purchaseRequest->items->map(static fn ($item): array => [
                    'catalog_item_id' => $item->item_id,
                    'item_name' => $item->item_name,
                    'desc' => $item->desc ?? '',
                    'unit' => $item->unit,
                    'qty' => (string) (float) $item->qty,
                    'unit_price' => (string) (float) $item->unit_price,
                ])->all(),
            ],
            ...$this->formReferenceData($user, $organization, $purchaseRequest->id),
        ]);
    }

    public function update(
        StorePurchaseRequestRequest $request,
        PurchaseRequest $purchaseRequest,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);
        abort_if($purchaseRequest->org_id !== $organization->id, 403);
        abort_if($purchaseRequest->req_uid !== $user->id && ! $role->canManageOrganization(), 403);

        $payload = $request->toServicePayload();
        $this->ensureDepartmentAllowedForUser($payload['department_id'], $user, $organization);

        $submitNow = $request->boolean('submit_now');

        try {
            $updated = $this->purchaseRequests->updateDraft($purchaseRequest, $organization, $user, $payload, $submitNow);
        } catch (OverBudgetException $exception) {
            return back()->withErrors(['department_id' => $exception->getMessage()])->withInput();
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return to_route('purchase-requests.show', $updated)
            ->with('success', $submitNow ? __('app.pr.submitted') : __('app.pr.updated'));
    }

    public function submit(Request $request, PurchaseRequest $purchaseRequest, TenantContext $tenantContext): RedirectResponse
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);
        abort_if($purchaseRequest->org_id !== $organization->id, 403);
        abort_if($purchaseRequest->req_uid !== $user->id && ! $role->canManageOrganization(), 403);

        try {
            $this->purchaseRequests->submit($purchaseRequest, $organization, $user);
        } catch (OverBudgetException $exception) {
            return back()->with('error', $exception->getMessage());
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', __('app.pr.submitted'));
    }

    public function duplicate(Request $request, PurchaseRequest $purchaseRequest, TenantContext $tenantContext): RedirectResponse
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);
        abort_if($purchaseRequest->org_id !== $organization->id, 403);
        abort_if($purchaseRequest->req_uid !== $user->id && ! $role->canManageOrganization(), 403);

        try {
            $duplicated = $this->purchaseRequests->duplicateFromRejected($purchaseRequest, $organization, $user);
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return to_route('purchase-requests.edit', $duplicated)
            ->with('success', __('app.pr.duplicated'));
    }

    public function cancel(Request $request, PurchaseRequest $purchaseRequest, TenantContext $tenantContext): RedirectResponse
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);
        abort_if($purchaseRequest->org_id !== $organization->id, 403);
        abort_if($purchaseRequest->req_uid !== $user->id && ! $role->canManageOrganization(), 403);

        try {
            $this->purchaseRequests->cancel($purchaseRequest, $organization, $user);
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', __('app.pr.cancelled'));
    }

    public function reissueDevLink(Request $request, PurchaseRequest $purchaseRequest, TenantContext $tenantContext): RedirectResponse
    {
        abort_unless(app()->environment(['local', 'testing']), 404);

        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);
        abort_if($purchaseRequest->org_id !== $organization->id, 403);

        $activeStep = ApprovalStep::forOrganization($organization->id)
            ->where('pr_id', $purchaseRequest->id)
            ->where('status', 'pending')
            ->orderBy('step_no')
            ->first();

        abort_if($activeStep === null, 404);
        abort_if($activeStep->aprv_uid !== $user->id && ! $role->canManageOrganization(), 403);

        $approver = User::query()->findOrFail($activeStep->aprv_uid);
        $plainToken = $this->magicLinks->issueForApprovalStep($activeStep, $organization);

        $this->notifications->dispatchForStep(
            organization: $organization,
            purchaseRequest: $purchaseRequest,
            step: $activeStep,
            approver: $approver,
            plainToken: $plainToken,
        );

        return back()->with('success', __('app.pr.dev_link_generated'));
    }

    /**
     * @return array{
     *     departments: list<array{
     *         id: int,
     *         code: string,
     *         name: string,
     *         budget: array{has_budget: bool, currency: string, allocated: float, committed: float, spent: float, available: float}
     *     }>,
     *     vendors: list<array{id: int, code: string, name: string}>,
     *     catalogItems: list<array{id: int, sku: string|null, name: string, unit: string, buy_type: string, vendor_id: int|null, last_price: float}>
     * }
     */
    private function formReferenceData(User $user, Organization $organization, ?int $excludePrId = null): array
    {
        $accessibleIds = $user->accessibleDepartmentIds($organization);

        $departmentsQuery = Department::query()
            ->where('is_active', true)
            ->orderBy('name');

        if ($accessibleIds !== null) {
            $departmentsQuery->whereIn('id', $accessibleIds);
        }

        $departments = array_values(
            $departmentsQuery
                ->get()
                ->map(function (Department $department) use ($organization, $excludePrId): array {
                    $check = $this->budgetGuard->evaluateForSubmission(
                        organization: $organization,
                        department: $department,
                        requestedAmount: 0.0,
                        targetDate: now(),
                        lockForUpdate: false,
                        excludePrId: $excludePrId,
                        enforceBlock: false,
                    );

                    return [
                        'id' => $department->id,
                        'code' => $department->code,
                        'name' => $department->name,
                        'budget' => [
                            'has_budget' => $check->hasBudget,
                            'currency' => $check->currency,
                            'allocated' => $check->allocated,
                            'committed' => $check->committed,
                            'spent' => $check->spent,
                            'available' => $check->available,
                        ],
                    ];
                })
                ->all()
        );

        $vendors = array_values(
            Vendor::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'code', 'name'])
                ->map(static fn (Vendor $vendor): array => [
                    'id' => $vendor->id,
                    'code' => $vendor->code,
                    'name' => $vendor->name,
                ])
                ->all()
        );

        $catalogItems = array_values(
            CatalogItem::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'sku', 'name', 'unit', 'buy_type', 'vendor_id', 'last_price'])
                ->map(static fn (CatalogItem $item): array => [
                    'id' => $item->id,
                    'sku' => $item->sku,
                    'name' => $item->name,
                    'unit' => $item->unit,
                    'buy_type' => $item->buy_type->value,
                    'vendor_id' => $item->vendor_id,
                    'last_price' => (float) $item->last_price,
                ])
                ->all()
        );

        return [
            'departments' => $departments,
            'vendors' => $vendors,
            'catalogItems' => $catalogItems,
        ];
    }

    private function ensureDepartmentAllowedForUser(int $departmentId, User $user, Organization $organization): void
    {
        $accessibleIds = $user->accessibleDepartmentIds($organization);
        if ($accessibleIds !== null && ! in_array($departmentId, $accessibleIds, true)) {
            abort(403);
        }
    }

    private function authorizeReadAccess(PurchaseRequest $purchaseRequest, User $user, Organization $organization): void
    {
        abort_if($purchaseRequest->org_id !== $organization->id, 403);

        $accessibleIds = $user->accessibleDepartmentIds($organization);
        if ($accessibleIds === null) {
            return;
        }

        if ($purchaseRequest->req_uid === $user->id || in_array($purchaseRequest->dept_id, $accessibleIds, true)) {
            return;
        }

        $isApprover = ApprovalStep::forOrganization($organization->id)
            ->where('pr_id', $purchaseRequest->id)
            ->where('aprv_uid', $user->id)
            ->exists();

        abort_unless($isApprover, 403);
    }
}
