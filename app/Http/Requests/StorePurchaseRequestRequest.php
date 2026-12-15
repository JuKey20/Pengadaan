<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePurchaseRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);

        return $tenantContext->organization() !== null
            && $tenantContext->membership() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);
        $orgId = $tenantContext->id() ?? 0;

        return [
            'department_id' => [
                'required',
                'integer',
                Rule::exists('depts', 'id')->where('org_id', $orgId)->where('is_active', true),
            ],
            'vendor_id' => [
                'nullable',
                'integer',
                Rule::exists('vendors', 'id')->where('org_id', $orgId)->where('is_active', true),
            ],
            'buy_type' => ['required', 'string', 'in:goods,service'],
            'title' => ['required', 'string', 'min:3', 'max:160'],
            'reason' => ['nullable', 'string', 'max:2000'],
            'need_dt' => ['nullable', 'date'],
            'submit_now' => ['sometimes', 'boolean'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.catalog_item_id' => [
                'nullable',
                'integer',
                Rule::exists('items', 'id')->where('org_id', $orgId),
            ],
            'items.*.item_name' => ['required', 'string', 'min:2', 'max:160'],
            'items.*.desc' => ['nullable', 'string', 'max:500'],
            'items.*.unit' => ['required', 'string', 'min:1', 'max:24'],
            'items.*.qty' => ['required', 'numeric', 'gt:0', 'max:999999'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0', 'max:999999999999'],
        ];
    }

    /**
     * @return array{
     *     department_id: int,
     *     vendor_id: int|null,
     *     buy_type: string,
     *     title: string,
     *     reason: string|null,
     *     need_dt: string|null,
     *     items: list<array{
     *         catalog_item_id: int|null,
     *         item_name: string,
     *         desc: string|null,
     *         unit: string,
     *         qty: float,
     *         unit_price: float
     *     }>
     * }
     */
    public function toServicePayload(): array
    {
        /** @var array<string, mixed> $validated */
        $validated = $this->validated();

        /** @var list<array<string, mixed>> $rawItems */
        $rawItems = is_array($validated['items'] ?? null) ? array_values($validated['items']) : [];

        $items = [];
        foreach ($rawItems as $rawItem) {
            $catalogId = $rawItem['catalog_item_id'] ?? null;
            $desc = $rawItem['desc'] ?? null;

            $items[] = [
                'catalog_item_id' => is_numeric($catalogId) ? (int) $catalogId : null,
                'item_name' => (string) ($rawItem['item_name'] ?? ''),
                'desc' => is_string($desc) && trim($desc) !== '' ? trim($desc) : null,
                'unit' => (string) ($rawItem['unit'] ?? 'pcs'),
                'qty' => (float) ($rawItem['qty'] ?? 0),
                'unit_price' => (float) ($rawItem['unit_price'] ?? 0),
            ];
        }

        $vendorId = $validated['vendor_id'] ?? null;
        $reason = $validated['reason'] ?? null;
        $needDt = $validated['need_dt'] ?? null;

        return [
            'department_id' => (int) ($validated['department_id'] ?? 0),
            'vendor_id' => is_numeric($vendorId) ? (int) $vendorId : null,
            'buy_type' => (string) ($validated['buy_type'] ?? 'goods'),
            'title' => (string) ($validated['title'] ?? ''),
            'reason' => is_string($reason) && trim($reason) !== '' ? trim($reason) : null,
            'need_dt' => is_string($needDt) && $needDt !== '' ? $needDt : null,
            'items' => $items,
        ];
    }
}
