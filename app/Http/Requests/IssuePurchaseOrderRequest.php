<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IssuePurchaseOrderRequest extends FormRequest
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
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);
        $orgId = $tenantContext->id() ?? 0;

        return [
            'vendor_id' => [
                'required',
                'integer',
                Rule::exists('vendors', 'id')->where('org_id', $orgId)->where('is_active', true),
            ],
            'pay_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'ship_addr' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'item_prices' => ['sometimes', 'array'],
            'item_prices.*' => ['numeric', 'min:0', 'max:999999999999'],
        ];
    }
}
