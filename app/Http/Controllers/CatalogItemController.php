<?php

namespace App\Http\Controllers;

use App\Enums\PurchaseType;
use App\Models\CatalogItem;
use App\Models\Vendor;
use App\Support\AuditLogger;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CatalogItemController extends Controller
{
    public function index(): Response
    {
        $items = CatalogItem::query()
            ->with('defaultVendor:id,code,name')
            ->orderBy('name')
            ->get()
            ->map(static fn (CatalogItem $item): array => [
                'id' => $item->id,
                'sku' => $item->sku,
                'name' => $item->name,
                'description' => $item->description,
                'unit' => $item->unit,
                'purchase_type' => $item->purchase_type->value,
                'currency' => $item->currency,
                'last_unit_price' => (float) $item->last_unit_price,
                'is_active' => $item->is_active,
                'default_vendor' => $item->defaultVendor ? [
                    'id' => $item->defaultVendor->id,
                    'code' => $item->defaultVendor->code,
                    'name' => $item->defaultVendor->name,
                ] : null,
            ])
            ->all();

        $vendors = Vendor::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'code', 'name'])
            ->map(static fn (Vendor $vendor): array => [
                'id' => $vendor->id,
                'code' => $vendor->code,
                'name' => $vendor->name,
            ])
            ->all();

        return Inertia::render('catalog-items/index', [
            'items' => $items,
            'vendors' => $vendors,
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageMasterData(), 403);

        $validated = $request->validate([
            'sku' => [
                'nullable',
                'string',
                'max:48',
                Rule::unique('catalog_items', 'sku')->where('organization_id', $organization->id),
            ],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
            'unit' => ['required', 'string', 'max:32'],
            'purchase_type' => ['required', Rule::enum(PurchaseType::class)],
            'default_vendor_id' => [
                'nullable',
                'integer',
                Rule::exists('vendors', 'id')->where('organization_id', $organization->id),
            ],
            'last_unit_price' => ['required', 'numeric', 'min:0'],
        ]);

        $item = CatalogItem::create([
            'sku' => $validated['sku'] ? strtoupper(trim((string) $validated['sku'])) : null,
            'name' => trim((string) $validated['name']),
            'description' => $validated['description'] ?? null,
            'unit' => trim((string) $validated['unit']),
            'purchase_type' => $validated['purchase_type'],
            'default_vendor_id' => $validated['default_vendor_id'] ?? null,
            'currency' => $organization->default_currency,
            'last_unit_price' => $validated['last_unit_price'],
            'is_active' => true,
        ]);

        AuditLogger::record(
            event: 'catalog_item.created',
            auditable: $item,
            actor: $request->user(),
            newValues: ['name' => $item->name, 'purchase_type' => $item->purchase_type->value],
        );

        return back()->with('success', __('app.catalog.created'));
    }
}
