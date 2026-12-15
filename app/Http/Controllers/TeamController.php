<?php

namespace App\Http\Controllers;

use App\Domain\Billing\Services\SubscriptionGuardService;
use App\Enums\OrganizationRole;
use App\Models\Department;
use App\Models\OrganizationMember;
use App\Models\OrgInvite;
use App\Support\AuditLogger;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();
        abort_if($organization === null, 403);

        $members = OrganizationMember::query()
            ->where('org_id', $organization->id)
            ->with(['user:id,name,email', 'department:id,code,name'])
            ->orderBy('id')
            ->get()
            ->map(static function (OrganizationMember $member): array {
                $user = $member->user;

                return [
                    'id' => $member->id,
                    'user_id' => $member->user_id,
                    'name' => $user !== null ? $user->name : '-',
                    'email' => $user !== null ? $user->email : '-',
                    'role' => $member->role->value,
                    'department' => $member->department ? [
                        'id' => $member->department->id,
                        'code' => $member->department->code,
                        'name' => $member->department->name,
                    ] : null,
                    'wa_phone' => $member->wa_phone,
                    'is_active' => $member->is_active,
                ];
            })
            ->all();

        $invites = OrgInvite::query()
            ->whereNull('accepted_at')
            ->with(['department:id,code,name', 'inviter:id,name'])
            ->latest()
            ->get()
            ->map(static fn (OrgInvite $invite): array => [
                'id' => $invite->id,
                'email' => $invite->email,
                'role' => $invite->role->value,
                'department' => $invite->department?->name,
                'inviter' => $invite->inviter?->name,
                'expires_at' => $invite->expires_at->toIso8601String(),
                'is_expired' => $invite->isExpired(),
            ])
            ->all();

        $departments = Department::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'code', 'name'])
            ->map(static fn (Department $dept): array => [
                'id' => $dept->id,
                'code' => $dept->code,
                'name' => $dept->name,
            ])
            ->all();

        return Inertia::render('team/index', [
            'members' => $members,
            'invites' => $invites,
            'departments' => $departments,
        ]);
    }

    public function storeInvite(
        Request $request,
        TenantContext $tenantContext,
        SubscriptionGuardService $subscriptionGuard,
    ): RedirectResponse {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        $actor = $request->user();
        abort_if($organization === null || $role === null || $actor === null || ! $role->canManageOrganization(), 403);

        try {
            $subscriptionGuard->assertCanAddUser($organization);
        } catch (\InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        $validated = $request->validate([
            'email' => ['required', 'string', 'lowercase', 'email', 'max:150'],
            'role' => ['required', Rule::enum(OrganizationRole::class)],
            'department_id' => [
                'nullable',
                'integer',
                Rule::exists('depts', 'id')->where('org_id', $organization->id),
            ],
        ]);

        $plainToken = Str::random(64);

        $invite = OrgInvite::create([
            'dept_id' => $validated['department_id'] ?? null,
            'invited_by' => $actor->id,
            'email' => (string) $validated['email'],
            'role' => $validated['role'],
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => now()->addDays(7),
        ]);

        AuditLogger::record(
            event: 'team.invited',
            auditable: $invite,
            actor: $actor,
            newValues: ['email' => $invite->email, 'role' => $invite->role->value],
        );

        return back()->with('success', __('app.team.invited'));
    }

    public function acceptInvite(Request $request, string $token): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $tokenHash = hash('sha256', $token);

        $invite = OrgInvite::withoutTenantScope()
            ->where('token_hash', $tokenHash)
            ->whereNull('accepted_at')
            ->firstOrFail();

        abort_if($invite->isExpired(), 410, 'Invite link has expired.');
        abort_if(strtolower($user->email) !== strtolower($invite->email), 403, 'Invite email mismatch.');

        DB::transaction(function () use ($invite, $user): void {
            OrganizationMember::updateOrCreate(
                ['org_id' => $invite->org_id, 'user_id' => $user->id],
                [
                    'dept_id' => $invite->dept_id,
                    'role' => $invite->role,
                    'is_active' => true,
                ]
            );

            $invite->forceFill(['accepted_at' => now()])->save();

            $user->forceFill(['curr_org_id' => $invite->org_id])->save();

            AuditLogger::record(
                event: 'team.invite_accepted',
                auditable: $invite,
                actor: $user,
                newValues: ['email' => $user->email, 'role' => $invite->role->value],
                orgId: $invite->org_id,
            );
        });

        return redirect()->route('dashboard')->with('success', __('app.team.invite_accepted'));
    }

    public function updateRole(Request $request, OrganizationMember $member, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageOrganization(), 403);
        abort_if($member->org_id !== $organization->id, 404);

        $validated = $request->validate([
            'role' => ['required', Rule::enum(OrganizationRole::class)],
            'department_id' => [
                'nullable',
                'integer',
                Rule::exists('depts', 'id')->where('org_id', $organization->id),
            ],
        ]);

        $oldRole = $member->role->value;

        $member->update([
            'role' => $validated['role'],
            'dept_id' => $validated['department_id'] ?? $member->dept_id,
        ]);

        AuditLogger::record(
            event: 'team.role_updated',
            auditable: $member,
            actor: $request->user(),
            oldValues: ['role' => $oldRole],
            newValues: ['role' => $member->role->value],
            orgId: $organization->id,
        );

        return back()->with('success', __('app.team.role_updated'));
    }
}
