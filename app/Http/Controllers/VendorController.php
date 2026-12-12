<?php

namespace App\Http\Controllers;

use App\Models\Vendor;
use App\Support\AuditLogger;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class VendorController extends Controller
{
    public function index(): Response
    {
        $vendors = Vendor::query()
            ->withCount('purchaseOrders')
            ->orderBy('name')
            ->get()
            ->map(static fn (Vendor $vendor): array => [
                'id' => $vendor->id,
                'code' => $vendor->code,
                'name' => $vendor->name,
                'contact_name' => $vendor->pic_name,
                'email' => $vendor->email,
                'whatsapp_number' => $vendor->wa_phone,
                'tax_id' => $vendor->tax_id,
                'bank_name' => $vendor->bank_name,
                'bank_account_number' => $vendor->bank_acct,
                'bank_account_holder' => $vendor->bank_hold,
                'payment_terms_days' => $vendor->pay_days,
                'address' => $vendor->address,
                'is_active' => $vendor->is_active,
                'purchase_orders_count' => (int) ($vendor->getAttribute('purchase_orders_count') ?? 0),
            ])
            ->all();

        return Inertia::render('vendors/index', [
            'vendors' => $vendors,
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageMasterData(), 403);

        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:32',
                Rule::unique('vendors', 'code')->where('org_id', $organization->id),
            ],
            'name' => ['required', 'string', 'max:150'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:150'],
            'whatsapp_number' => ['nullable', 'string', 'max:32'],
            'tax_id' => ['nullable', 'string', 'max:64'],
            'bank_name' => ['nullable', 'string', 'max:100'],
            'bank_account_number' => ['nullable', 'string', 'max:64'],
            'bank_account_holder' => ['nullable', 'string', 'max:120'],
            'payment_terms_days' => ['required', 'integer', 'min:0', 'max:365'],
            'address' => ['nullable', 'string', 'max:500'],
        ]);

        $vendor = Vendor::create([
            'code' => strtoupper(trim((string) $validated['code'])),
            'name' => trim((string) $validated['name']),
            'pic_name' => $validated['contact_name'] ?? null,
            'email' => $validated['email'] ?? null,
            'wa_phone' => $validated['whatsapp_number'] ?? null,
            'tax_id' => $validated['tax_id'] ?? null,
            'bank_name' => $validated['bank_name'] ?? null,
            'bank_acct' => $validated['bank_account_number'] ?? null,
            'bank_hold' => $validated['bank_account_holder'] ?? null,
            'pay_days' => (int) $validated['payment_terms_days'],
            'address' => $validated['address'] ?? null,
            'is_active' => true,
        ]);

        AuditLogger::record(
            event: 'vendor.created',
            auditable: $vendor,
            actor: $request->user(),
            newValues: ['code' => $vendor->code, 'name' => $vendor->name],
        );

        return back()->with('success', __('app.vendors.created'));
    }
}
