<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;

class StoreGoodsReceiptRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);

        return $tenantContext->organization() !== null
            && $tenantContext->membership() !== null;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'rcv_at' => ['nullable', 'date'],
            'sj_no' => ['nullable', 'string', 'max:64'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'attachment' => [
                'nullable',
                'file',
                'mimes:pdf,jpg,jpeg,png,webp',
                'mimetypes:application/pdf,image/jpeg,image/png,image/webp',
                'max:10240',
            ],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.po_item_id' => ['required', 'integer'],
            'items.*.qty_rcv' => ['required', 'numeric', 'min:0', 'max:999999'],
            'items.*.cond_note' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array{
     *     rcv_at: string|null,
     *     sj_no: string|null,
     *     notes: string|null,
     *     items: list<array{po_item_id: int, qty_rcv: float, cond_note: string|null}>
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
            $condNote = $raw['cond_note'] ?? null;
            $items[] = [
                'po_item_id' => (int) ($raw['po_item_id'] ?? 0),
                'qty_rcv' => (float) ($raw['qty_rcv'] ?? 0),
                'cond_note' => is_string($condNote) && trim($condNote) !== '' ? trim($condNote) : null,
            ];
        }

        $rcvAt = $validated['rcv_at'] ?? null;
        $sjNo = $validated['sj_no'] ?? null;
        $notes = $validated['notes'] ?? null;

        return [
            'rcv_at' => is_string($rcvAt) && $rcvAt !== '' ? $rcvAt : null,
            'sj_no' => is_string($sjNo) && trim($sjNo) !== '' ? trim($sjNo) : null,
            'notes' => is_string($notes) && trim($notes) !== '' ? trim($notes) : null,
            'items' => $items,
        ];
    }
}
