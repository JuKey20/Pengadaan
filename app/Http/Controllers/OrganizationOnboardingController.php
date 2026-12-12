<?php

namespace App\Http\Controllers;

use App\Enums\OrganizationRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Plan;
use App\Models\Subscription;
use App\Support\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationOnboardingController extends Controller
{
    public function create(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('onboarding/organization', [
            'defaultLocale' => $user !== null ? $user->locale : app()->getLocale(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'default_currency' => ['required', 'string', 'in:IDR,USD,SGD,EUR'],
            'default_locale' => ['required', 'string', 'in:id,en'],
            'tax_label' => ['required', 'string', 'max:20'],
            'default_tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'budget_enforcement_mode' => ['required', 'string', 'in:warn,block'],
        ]);

        $user = $request->user();
        abort_if($user === null, 401);

        $organization = DB::transaction(function () use ($validated, $user, $request): Organization {
            $baseSlug = Str::slug((string) $validated['name']) ?: 'workspace';
            $slug = $baseSlug;
            $suffix = 1;

            while (Organization::where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$suffix}";
                $suffix++;
            }

            $trialEndsAt = now()->addDays(14);

            $organization = Organization::create([
                'name' => (string) $validated['name'],
                'slug' => $slug,
                'currency' => (string) $validated['default_currency'],
                'locale' => (string) $validated['default_locale'],
                'tax_lbl' => (string) $validated['tax_label'],
                'tax_pct' => $validated['default_tax_rate'],
                'budget_mode' => (string) $validated['budget_enforcement_mode'],
                'trial_end' => $trialEndsAt,
            ]);

            $opsDepartment = Department::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'code' => 'OPS',
                'name' => $validated['default_locale'] === 'id' ? 'Operasional' : 'Operations',
                'mgr_id' => $user->id,
                'is_active' => true,
            ]);

            Department::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'code' => 'FIN',
                'name' => $validated['default_locale'] === 'id' ? 'Keuangan & GA' : 'Finance & GA',
                'mgr_id' => $user->id,
                'is_active' => true,
            ]);

            OrganizationMember::create([
                'org_id' => $organization->id,
                'user_id' => $user->id,
                'dept_id' => $opsDepartment->id,
                'role' => OrganizationRole::Owner,
                'is_active' => true,
            ]);

            $growthPlan = Plan::firstOrCreate(
                ['code' => 'growth'],
                [
                    'name' => 'Growth',
                    'max_users' => 35,
                    'max_depts' => 15,
                    'max_pos' => 500,
                    'price_idr' => 999000,
                    'price_usd' => 79,
                    'is_active' => true,
                ]
            );

            Subscription::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'plan_id' => $growthPlan->id,
                'gateway' => 'sandbox',
                'currency' => (string) $validated['default_currency'],
                'status' => 'trialing',
                'trial_end' => $trialEndsAt,
                'start_at' => now(),
                'end_at' => $trialEndsAt,
            ]);

            $user->forceFill([
                'curr_org_id' => $organization->id,
                'locale' => (string) $validated['default_locale'],
            ])->save();

            AuditLogger::record(
                event: 'organization.created',
                auditable: $organization,
                actor: $user,
                newValues: [
                    'name' => $organization->name,
                    'currency' => $organization->currency,
                    'budget_mode' => $organization->budget_mode,
                ],
                orgId: $organization->id,
                ipAddress: $request->ip(),
            );

            return $organization;
        });

        $request->session()->put('locale', $organization->locale);

        return redirect()
            ->route('dashboard')
            ->with('success', __('app.onboarding.title'));
    }
}
