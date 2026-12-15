<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckoutBillingRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);
        $role = $tenantContext->role();

        return $tenantContext->organization() !== null
            && $role !== null
            && $role->canManageBilling();
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'plan_code' => ['required', 'string', Rule::in(['starter', 'growth', 'scale'])],
            'gateway' => ['required', 'string', Rule::in(['midtrans', 'lemonsqueezy', 'sandbox'])],
            'currency' => ['required', 'string', Rule::in(['IDR', 'USD'])],
        ];
    }
}
