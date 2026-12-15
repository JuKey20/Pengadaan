<?php

namespace App\Http\Controllers;

use App\Models\Organization;
use App\Models\User;
use App\Support\TenantContext;
use Database\Seeders\DemoOrganizationSeeder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class DemoLoginController extends Controller
{
    /**
     * Strictly whitelisted demo persona emails (cannot switch to any non-demo or superadmin account).
     *
     * @var array<string, string>
     */
    public const DEMO_PERSONAS = [
        'owner' => 'owner@kopinusantara.demo',
        'finance' => 'finance@kopinusantara.demo',
        'approver' => 'manager@kopinusantara.demo',
        'requester' => 'staff@kopinusantara.demo',
    ];

    public function login(Request $request): RedirectResponse
    {
        $demoOrg = Organization::query()
            ->where('slug', 'kopi-nusantara-ops')
            ->where('is_demo', true)
            ->first();

        $demoOwner = User::query()
            ->where('email', self::DEMO_PERSONAS['owner'])
            ->first();

        if ($demoOrg === null || $demoOwner === null) {
            app(DemoOrganizationSeeder::class)->run();
            $demoOrg = Organization::query()
                ->where('slug', 'kopi-nusantara-ops')
                ->where('is_demo', true)
                ->firstOrFail();
            $demoOwner = User::query()
                ->where('email', self::DEMO_PERSONAS['owner'])
                ->firstOrFail();
        }

        $demoOwner->forceFill(['curr_org_id' => $demoOrg->id])->save();

        Auth::login($demoOwner);
        $request->session()->regenerate();

        return redirect()
            ->route('dashboard')
            ->with('success', __('app.demo.welcome_banner'));
    }

    public function switchRole(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        abort_if($organization === null || ! $organization->is_demo, 403);

        $validated = $request->validate([
            'role' => ['required', 'string', 'in:owner,finance,approver,requester'],
        ]);

        /** @var string $roleKey */
        $roleKey = $validated['role'];
        $targetEmail = self::DEMO_PERSONAS[$roleKey];

        $targetUser = User::query()
            ->where('email', $targetEmail)
            ->first();

        abort_if($targetUser === null, 404);

        $targetUser->forceFill(['curr_org_id' => $organization->id])->save();

        Auth::login($targetUser);
        $request->session()->regenerate();

        return redirect()
            ->route('dashboard')
            ->with('success', __('app.demo.switched_role', ['role' => __('app.roles.'.$roleKey)]));
    }
}
