<?php

namespace App\Http\Requests;

use App\Enums\AccountingExportFormat;
use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AccountingExportRequest extends FormRequest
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
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'preset' => ['required', 'string', Rule::in(array_column(AccountingExportFormat::cases(), 'value'))],
            'file_format' => ['required', 'string', Rule::in(['csv', 'xls'])],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'match_scope' => ['nullable', 'string', Rule::in(['matched_only', 'all'])],
            'pay_stat' => ['nullable', 'string', Rule::in(['all', 'unpaid', 'scheduled', 'paid'])],
        ];
    }

    /**
     * @return array{
     *     date_from: string|null,
     *     date_to: string|null,
     *     match_scope: string,
     *     pay_stat: string
     * }
     */
    public function exportFilters(): array
    {
        $dateFrom = $this->string('date_from')->trim()->value();
        $dateTo = $this->string('date_to')->trim()->value();
        $matchScope = $this->string('match_scope')->trim()->value();
        $payStat = $this->string('pay_stat')->trim()->value();

        return [
            'date_from' => $dateFrom !== '' ? $dateFrom : null,
            'date_to' => $dateTo !== '' ? $dateTo : null,
            'match_scope' => $matchScope !== '' ? $matchScope : 'matched_only',
            'pay_stat' => $payStat !== '' ? $payStat : 'all',
        ];
    }
}
