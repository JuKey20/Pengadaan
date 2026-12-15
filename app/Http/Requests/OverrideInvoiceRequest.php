<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;

class OverrideInvoiceRequest extends FormRequest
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
            'note' => ['required', 'string', 'min:5', 'max:1000'],
        ];
    }
}
