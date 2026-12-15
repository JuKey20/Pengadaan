<?php

namespace App\Http\Requests;

use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;

class UploadOrgLogoRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);
        $role = $tenantContext->role();

        return $tenantContext->organization() !== null
            && $role !== null
            && $role->canManageOrganization();
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'logo' => [
                'required',
                'file',
                'image',
                'mimes:jpeg,jpg,png,webp',
                'mimetypes:image/jpeg,image/png,image/webp',
                'max:5120',
                'dimensions:min_width=64,min_height=64,max_width=6000,max_height=6000',
            ],
        ];
    }
}
