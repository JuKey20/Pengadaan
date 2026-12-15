<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;

class SendPurchaseOrderRequest extends FormRequest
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
            'pay_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'ship_addr' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
