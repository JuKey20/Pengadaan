<?php

namespace App\Http\Controllers;

use App\Domain\Reporting\Services\AccountingExportService;
use App\Enums\AccountingExportFormat;
use App\Http\Requests\AccountingExportRequest;
use App\Support\AuditLogger;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AccountingExportController extends Controller
{
    public function __construct(
        private readonly AccountingExportService $exporter,
    ) {}

    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageFinance(), 403);

        $presetValue = $request->string('preset')->trim()->value();
        $preset = AccountingExportFormat::tryFrom($presetValue) ?? AccountingExportFormat::Accurate;

        $fileFormat = $request->string('file_format')->trim()->value();
        if (! in_array($fileFormat, ['csv', 'xls'], true)) {
            $fileFormat = 'csv';
        }

        $dateFrom = $request->string('date_from')->trim()->value();
        $dateTo = $request->string('date_to')->trim()->value();
        $matchScope = $request->string('match_scope')->trim()->value();
        if (! in_array($matchScope, ['matched_only', 'all'], true)) {
            $matchScope = 'matched_only';
        }

        $payStat = $request->string('pay_stat')->trim()->value();
        if (! in_array($payStat, ['all', 'unpaid', 'scheduled', 'paid'], true)) {
            $payStat = 'all';
        }

        $filters = [
            'date_from' => $dateFrom !== '' ? $dateFrom : null,
            'date_to' => $dateTo !== '' ? $dateTo : null,
            'match_scope' => $matchScope,
            'pay_stat' => $payStat,
        ];

        $preview = $this->exporter->buildPreview($organization, $preset, $filters);

        $presets = array_map(
            static fn (AccountingExportFormat $case): array => [
                'value' => $case->value,
                'label' => $case->label(),
                'columns_count' => count($case->headers()),
            ],
            AccountingExportFormat::cases(),
        );

        return Inertia::render('reports/export', [
            'presets' => $presets,
            'preview' => $preview,
            'currency' => $organization->currency,
            'filters' => [
                'preset' => $preset->value,
                'file_format' => $fileFormat,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'match_scope' => $matchScope,
                'pay_stat' => $payStat,
            ],
        ]);
    }

    public function download(
        AccountingExportRequest $request,
        TenantContext $tenantContext,
    ): StreamedResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $preset = AccountingExportFormat::from($request->string('preset')->value());
        $fileFormat = $request->string('file_format')->value();
        $filters = $request->exportFilters();

        AuditLogger::record(
            event: 'report.exported',
            auditable: $organization,
            actor: $user,
            newValues: [
                'preset' => $preset->value,
                'file_format' => $fileFormat,
                'date_from' => $filters['date_from'],
                'date_to' => $filters['date_to'],
                'match_scope' => $filters['match_scope'],
                'pay_stat' => $filters['pay_stat'],
            ],
            orgId: $organization->id,
            ipAddress: $request->ip(),
        );

        return $this->exporter->streamDownload($organization, $preset, $fileFormat, $filters);
    }
}
