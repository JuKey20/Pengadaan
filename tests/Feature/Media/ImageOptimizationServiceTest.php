<?php

use App\Enums\MediaPreset;
use App\Support\Media\ImageOptimizationService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('logo preset scales down proportionally, outputs webp and png fallback, and never upscales', function () {
    Storage::fake('local');
    $service = new ImageOptimizationService;

    $largeLogo = UploadedFile::fake()->image('brand.png', 1200, 600);
    $result = $service->store($largeLogo, 42, MediaPreset::Logo);

    expect($result->disk)->toBe('local');
    expect($result->mimeType)->toBe('image/webp');
    expect($result->width)->toBe(512);
    expect($result->height)->toBe(256);
    expect($result->path)->toStartWith('orgs/42/logo/');
    expect($result->path)->toEndWith('.webp');
    expect($result->pdfPath)->not->toBeNull();
    expect($result->thumbPath)->toBeNull();

    Storage::disk('local')->assertExists($result->path);
    Storage::disk('local')->assertExists((string) $result->pdfPath);

    $smallLogo = UploadedFile::fake()->image('small.png', 120, 60);
    $smallResult = $service->store($smallLogo, 42, MediaPreset::Logo);

    expect($smallResult->width)->toBe(120);
    expect($smallResult->height)->toBe(60);
});

test('document preset generates display webp and 400px thumbnail', function () {
    Storage::fake('local');
    $service = new ImageOptimizationService;

    $receipt = UploadedFile::fake()->image('surat-jalan.jpg', 2400, 1800);
    $result = $service->store($receipt, 7, MediaPreset::Document);

    expect($result->width)->toBe(1600);
    expect($result->height)->toBe(1200);
    expect($result->pdfPath)->toBeNull();
    expect($result->thumbPath)->not->toBeNull();
    expect($result->thumbPath)->toEndWith('_thumb.webp');

    Storage::disk('local')->assertExists($result->path);
    Storage::disk('local')->assertExists((string) $result->thumbPath);

    $service->deleteMedia('local', $result->path, 7);

    Storage::disk('local')->assertMissing($result->path);
    Storage::disk('local')->assertMissing((string) $result->thumbPath);
});

test('image optimizer rejects svg files, spoofed php payloads, and cross-tenant deletions', function () {
    Storage::fake('local');
    $service = new ImageOptimizationService;

    $svgFile = UploadedFile::fake()->createWithContent(
        'malicious.svg',
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );

    expect(fn () => $service->store($svgFile, 10, MediaPreset::Logo))
        ->toThrow(InvalidArgumentException::class);

    $spoofedFile = UploadedFile::fake()->createWithContent(
        'exploit.jpg',
        '<?php echo "owned"; ?>',
    );

    expect(fn () => $service->store($spoofedFile, 10, MediaPreset::Logo))
        ->toThrow(InvalidArgumentException::class);

    $valid = $service->store(UploadedFile::fake()->image('logo.png', 300, 150), 10, MediaPreset::Logo);

    // Attempt deletion from wrong tenant ID or traversal path must be ignored
    $service->deleteMedia('local', $valid->path, 99);
    $service->deleteMedia('local', '../'.$valid->path, 10);

    Storage::disk('local')->assertExists($valid->path);
});
