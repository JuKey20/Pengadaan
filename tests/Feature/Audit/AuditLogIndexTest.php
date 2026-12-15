<?php

use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use App\Support\AuditLogger;
use Inertia\Testing\AssertableInertia as Assert;

test('permanent audit logs enforce owner/admin RBAC, tenant isolation, and search filters', function () {
    $ownerA = User::factory()->create();
    $adminA = User::factory()->create();
    $financeA = User::factory()->create();
    $approverA = User::factory()->create();
    $requesterA = User::factory()->create();
    $ownerB = User::factory()->create();

    $orgA = Organization::create(['name' => 'PT Audit Alpha', 'slug' => 'pt-audit-alpha']);
    $orgB = Organization::create(['name' => 'PT Audit Beta', 'slug' => 'pt-audit-beta']);

    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $ownerA->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $adminA->id, 'role' => OrganizationRole::Admin, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $financeA->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $approverA->id, 'role' => OrganizationRole::Approver, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $requesterA->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgB->id, 'user_id' => $ownerB->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);

    foreach ([$ownerA, $adminA, $financeA, $approverA, $requesterA] as $u) {
        $u->forceFill(['curr_org_id' => $orgA->id])->save();
    }
    $ownerB->forceFill(['curr_org_id' => $orgB->id])->save();

    AuditLogger::record(
        event: 'org.updated',
        auditable: $orgA,
        actor: $ownerA,
        oldValues: ['name' => 'Old'],
        newValues: ['name' => 'PT Audit Alpha'],
        orgId: $orgA->id,
    );
    AuditLogger::record(
        event: 'invoice.override_approved',
        auditable: $orgA,
        actor: $financeA,
        newValues: ['note' => 'Approved'],
        orgId: $orgA->id,
    );
    AuditLogger::record(
        event: 'org.secret_beta',
        auditable: $orgB,
        actor: $ownerB,
        newValues: ['secret' => true],
        orgId: $orgB->id,
    );

    // Owner and Admin can view Tenant A audit logs only
    $this->actingAs($ownerA)
        ->get(route('audit-logs.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('audit-logs/index')
            ->where('logs.total', 2)
        );

    $this->actingAs($adminA)
        ->get(route('audit-logs.index', ['event' => 'invoice.override_approved']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('logs.total', 1)
            ->where('logs.data.0.event', 'invoice.override_approved')
        );

    // Finance, Approver, and Requester are strictly blocked (403)
    $this->actingAs($financeA)->get(route('audit-logs.index'))->assertForbidden();
    $this->actingAs($approverA)->get(route('audit-logs.index'))->assertForbidden();
    $this->actingAs($requesterA)->get(route('audit-logs.index'))->assertForbidden();

    // Tenant B only sees Tenant B audit logs
    $this->actingAs($ownerB)
        ->get(route('audit-logs.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('logs.total', 1)
            ->where('logs.data.0.event', 'org.secret_beta')
        );
});
