<?php

namespace App\Http\Controllers;

use App\Support\AuditLogger;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrgSettingsController extends Controller
{
    public function edit(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageOrganization(), 403);

        return Inertia::render('org-settings/edit', [
            'organization' => [
                'name' => $organization->name,
                'currency' => $organization->currency,
                'locale' => $organization->locale,
                'tax_lbl' => $organization->tax_lbl,
                'tax_pct' => (float) $organization->tax_pct,
                'po_pfx' => $organization->po_pfx,
                'pr_pfx' => $organization->pr_pfx,
                'grn_pfx' => $organization->grn_pfx,
                'budget_mode' => $organization->budget_mode,
                'tol_pct' => (float) $organization->tol_pct,
                'wa_driver' => $organization->wa_driver,
                'slack_url' => $organization->slack_url ?? '',
                'logo_path' => $organization->logo_path,
            ],
        ]);
    }

    public function update(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageOrganization(), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'currency' => ['required', 'string', 'in:IDR,USD,SGD,EUR'],
            'locale' => ['required', 'string', 'in:id,en'],
            'tax_lbl' => ['required', 'string', 'max:20'],
            'tax_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'po_pfx' => ['required', 'string', 'max:16'],
            'pr_pfx' => ['required', 'string', 'max:16'],
            'grn_pfx' => ['required', 'string', 'max:16'],
            'budget_mode' => ['required', 'string', 'in:warn,block'],
            'tol_pct' => ['required', 'numeric', 'min:0', 'max:25'],
            'wa_driver' => ['required', 'string', 'in:log,fonnte,meta_cloud'],
            'slack_url' => ['nullable', 'url', 'max:255'],
        ]);

        $oldValues = [
            'name' => $organization->name,
            'budget_mode' => $organization->budget_mode,
            'tol_pct' => (float) $organization->tol_pct,
        ];

        $organization->update([
            'name' => trim((string) $validated['name']),
            'currency' => (string) $validated['currency'],
            'locale' => (string) $validated['locale'],
            'tax_lbl' => trim((string) $validated['tax_lbl']),
            'tax_pct' => $validated['tax_pct'],
            'po_pfx' => strtoupper(trim((string) $validated['po_pfx'])),
            'pr_pfx' => strtoupper(trim((string) $validated['pr_pfx'])),
            'grn_pfx' => strtoupper(trim((string) $validated['grn_pfx'])),
            'budget_mode' => (string) $validated['budget_mode'],
            'tol_pct' => $validated['tol_pct'],
            'wa_driver' => (string) $validated['wa_driver'],
            'slack_url' => $validated['slack_url'] ?: null,
        ]);

        AuditLogger::record(
            event: 'organization.updated',
            auditable: $organization,
            actor: $request->user(),
            oldValues: $oldValues,
            newValues: [
                'name' => $organization->name,
                'budget_mode' => $organization->budget_mode,
                'tol_pct' => (float) $organization->tol_pct,
            ],
            orgId: $organization->id,
        );

        return back()->with('success', __('app.org_settings.updated'));
    }
}
