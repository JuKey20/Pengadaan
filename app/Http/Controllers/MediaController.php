<?php

namespace App\Http\Controllers;

use App\Enums\MediaPreset;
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
}
