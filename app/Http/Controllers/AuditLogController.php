<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageOrganization(), 403);

        $eventFilter = $request->string('event')->trim()->value();
        $search = $request->string('q')->trim()->value();
        $dateFrom = $request->string('date_from')->trim()->value();
        $dateTo = $request->string('date_to')->trim()->value();

        $query = AuditLog::forOrganization($organization->id)
            ->latest('created_at')
            ->latest('id');

        if ($eventFilter !== '' && $eventFilter !== 'all') {
            $query->where('event', $eventFilter);
        }

        if ($search !== '') {
            $query->where(static function ($q) use ($search): void {
                $q->where('actor_lbl', 'like', "%{$search}%")
                    ->orWhere('event', 'like', "%{$search}%")
                    ->orWhere('aud_type', 'like', "%{$search}%")
                    ->orWhere('ip_addr', 'like', "%{$search}%");
            });
        }

        if ($dateFrom !== '') {
            $query->whereDate('created_at', '>=', $dateFrom);
        }

        if ($dateTo !== '') {
            $query->whereDate('created_at', '<=', $dateTo);
        }

        $paginator = $query->paginate(25)->withQueryString();

        $rows = array_values(
            collect($paginator->items())->map(static function (AuditLog $log): array {
                $shortType = class_basename($log->aud_type);

                return [
                    'id' => $log->id,
                    'actor_label' => $log->actor_lbl,
                    'event' => $log->event,
                    'model_type' => $shortType,
                    'model_id' => $log->aud_id,
                    'old_json' => $log->old_json,
                    'new_json' => $log->new_json,
                    'ip_addr' => $log->ip_addr,
                    'created_at' => $log->created_at->toIso8601String(),
                ];
            })->all()
        );

        /** @var list<string> $availableEvents */
        $availableEvents = array_values(
            AuditLog::forOrganization($organization->id)
                ->select('event')
                ->distinct()
                ->orderBy('event')
                ->pluck('event')
                ->filter(static fn ($val): bool => is_string($val))
                ->all()
        );

        return Inertia::render('audit-logs/index', [
            'logs' => [
                'data' => $rows,
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'next_page_url' => $paginator->nextPageUrl(),
            ],
            'availableEvents' => $availableEvents,
            'filters' => [
                'event' => $eventFilter !== '' ? $eventFilter : 'all',
                'q' => $search,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }
}
