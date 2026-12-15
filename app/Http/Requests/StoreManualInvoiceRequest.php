<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;

class StoreManualInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);
        $role = $tenantContext->role();

        return $tenantContext->organization() !== null
            && $role !== null
            && $role->canManageFinance();
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'inv_no' => ['required', 'string', 'min:2', 'max:64'],
            'inv_dt' => ['required', 'date'],
            'due_dt' => ['nullable', 'date', 'after_or_equal:inv_dt'],
            'attachment' => [
                'nullable',
                'file',
                'mimes:pdf,jpg,jpeg,png,webp',
                'mimetypes:application/pdf,image/jpeg,image/png,image/webp',
                'max:10240',
            ],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.po_item_id' => ['required', 'integer'],
            'items.*.qty_bill' => ['required', 'numeric', 'gt:0', 'max:999999'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0', 'max:999999999999'],
        ];
    }

    /**
     * @return array{
     *     inv_no: string,
     *     inv_dt: string,
     *     due_dt: string|null,
     *     items: list<array{po_item_id: int, qty_bill: float, unit_price: float}>
     * }
     */
    public function toServicePayload(): array
    {
        /** @var array<string, mixed> $validated */
        $validated = $this->validated();

        /** @var list<array<string, mixed>> $rawItems */
        $rawItems = is_array($validated['items'] ?? null) ? array_values($validated['items']) : [];

        $items = [];
        foreach ($rawItems as $raw) {
            $items[] = [
                'po_item_id' => (int) ($raw['po_item_id'] ?? 0),
                'qty_bill' => (float) ($raw['qty_bill'] ?? 0),
                'unit_price' => (float) ($raw['unit_price'] ?? 0),
            ];
        }

        $dueDt = $validated['due_dt'] ?? null;

        return [
            'inv_no' => (string) ($validated['inv_no'] ?? ''),
            'inv_dt' => (string) ($validated['inv_dt'] ?? ''),
            'due_dt' => is_string($dueDt) && $dueDt !== '' ? $dueDt : null,
            'items' => $items,
        ];
    }
}
