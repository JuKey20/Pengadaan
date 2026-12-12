<?php

namespace App\Http\Controllers;

use App\Models\Organization;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class OrganizationSwitchController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'organization_ulid' => ['required', 'string'],
        ]);

        $user = $request->user();
        abort_if($user === null, 401);

        $organization = Organization::where('ulid', (string) $validated['organization_ulid'])->firstOrFail();

        $membership = $user->membershipFor($organization);

        abort_unless($membership !== null, 403, 'You do not belong to this organization.');

        $user->forceFill([
            'current_organization_id' => $organization->id,
        ])->save();

        return redirect()->route('dashboard');
    }
}
