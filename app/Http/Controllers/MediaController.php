<?php

namespace App\Http\Controllers;

use App\Enums\MediaPreset;
use App\Models\VendorInvoice;
use App\Support\TenantContext;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MediaController extends Controller
{
    public function orgLogo(string $orgUlid, TenantContext $tenantContext): StreamedResponse
    {
        $organization = $tenantContext->organization();
        abort_if($organization === null || $organization->ulid !== $orgUlid, 403);

        $path = $organization->logo_path;
        $expectedPrefix = sprintf('orgs/%d/', $organization->id);

        if (
            $path === null
            || $path === ''
            || str_contains($path, '..')
            || ! str_starts_with($path, $expectedPrefix)
        ) {
            abort(404);
        }

        $disk = Storage::disk(MediaPreset::Logo->disk());
        abort_unless($disk->exists($path), 404);

        $mimeType = str_ends_with($path, '.png') ? 'image/png' : 'image/webp';

        return $disk->response($path, null, [
            'Content-Type' => $mimeType,
            'Cache-Control' => 'private, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function invoiceFile(string $invoiceUlid, TenantContext $tenantContext): StreamedResponse
    {
        $organization = $tenantContext->organization();
        abort_if($organization === null, 403);

        $invoice = VendorInvoice::forOrganization($organization->id)
            ->where('ulid', $invoiceUlid)
            ->first();

        abort_if($invoice === null, 404);

        $path = $invoice->file_path;
        $expectedPrefix = sprintf('orgs/%d/', $organization->id);

        if (
            $path === null
            || $path === ''
            || str_contains($path, '..')
            || ! str_starts_with($path, $expectedPrefix)
        ) {
            abort(404);
        }

        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404);

        $mimeType = match (true) {
            str_ends_with($path, '.pdf') => 'application/pdf',
            str_ends_with($path, '.png') => 'image/png',
            str_ends_with($path, '.jpg'), str_ends_with($path, '.jpeg') => 'image/jpeg',
            default => 'image/webp',
        };

        return $disk->response($path, null, [
            'Content-Type' => $mimeType,
            'Cache-Control' => 'private, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
