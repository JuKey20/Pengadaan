<?php

namespace App\Support\Media;

use App\Enums\MediaPreset;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;

class ImageOptimizationService
{
    public const int MAX_IMAGE_BYTES = 5_242_880; // 5 MB per compressed image

    public const int MAX_PDF_BYTES = 10_485_760; // 10 MB per PDF document

    public const int MAX_SOURCE_DIMENSION = 6000;

    /**
     * @var list<string>
     */
    private const array ALLOWED_MIME_TYPES = [
        'image/jpeg',
        'image/png',
        'image/webp',
    ];

    public function store(UploadedFile $file, int $orgId, MediaPreset $preset): ProcessedMedia
    {
        $realPath = $file->getRealPath();

        if ($realPath === false || ! is_file($realPath)) {
            throw new InvalidArgumentException('Uploaded image file is unreadable.');
        }

        $fileSize = filesize($realPath);
        if ($fileSize === false || $fileSize <= 0 || $fileSize > self::MAX_IMAGE_BYTES) {
            throw new InvalidArgumentException('Image file exceeds maximum allowed size (5 MB).');
        }

        $mimeType = $this->detectRealMimeType($realPath);
        if (! in_array($mimeType, self::ALLOWED_MIME_TYPES, true)) {
            throw new InvalidArgumentException('Unsupported or unsafe image MIME type.');
        }

        $dimensions = @getimagesize($realPath);
        if ($dimensions === false) {
            throw new InvalidArgumentException('Unable to inspect image dimensions.');
        }

        $sourceWidth = (int) $dimensions[0];
        $sourceHeight = (int) $dimensions[1];

        if (
            $sourceWidth <= 0
            || $sourceHeight <= 0
            || $sourceWidth > self::MAX_SOURCE_DIMENSION
            || $sourceHeight > self::MAX_SOURCE_DIMENSION
        ) {
            throw new InvalidArgumentException('Image dimensions exceed safe processing limits (max 6000x6000 px).');
        }

        $sourceImage = $this->decodeImage($realPath, $mimeType);

        if ($mimeType === 'image/jpeg') {
            $sourceImage = $this->applyExifOrientation($sourceImage, $realPath);
        }

        $mainImage = $this->scaleDown(
            $sourceImage,
            $preset->maxWidth(),
            $preset->maxHeight(),
        );

        $webpBytes = $this->encodeWebp($mainImage, $preset->quality());
        $disk = $preset->disk();
        $ulid = strtolower((string) Str::ulid());
        $baseDirectory = sprintf('orgs/%d/%s', $orgId, $preset->value);
        $mainPath = "{$baseDirectory}/{$ulid}.webp";

        Storage::disk($disk)->put($mainPath, $webpBytes);

        $pdfPath = null;
        if ($preset->needsPngFallback()) {
            $pngBytes = $this->encodePng($mainImage);
            $pdfPath = "{$baseDirectory}/{$ulid}.png";
            Storage::disk($disk)->put($pdfPath, $pngBytes);
        }

        $thumbPath = null;
        if ($preset->needsThumbnail()) {
            $thumbImage = $this->scaleDown(
                $mainImage,
                $preset->thumbnailMaxDimension(),
                $preset->thumbnailMaxDimension(),
            );
            $thumbBytes = $this->encodeWebp($thumbImage, $preset->thumbnailQuality());
            $thumbPath = "{$baseDirectory}/{$ulid}_thumb.webp";
            Storage::disk($disk)->put($thumbPath, $thumbBytes);
        }

        return new ProcessedMedia(
            disk: $disk,
            path: $mainPath,
            thumbPath: $thumbPath,
            pdfPath: $pdfPath,
            mimeType: 'image/webp',
            width: imagesx($mainImage),
            height: imagesy($mainImage),
            sizeBytes: strlen($webpBytes),
        );
    }

    /**
     * Store either an optimized raster image (Document preset) or a verified PDF in private disk.
     *
     * @throws InvalidArgumentException
     */
    public function storeDocumentOrPdf(UploadedFile $file, int $orgId, string $pdfSubfolder = 'doc'): string
    {
        $realPath = $file->getRealPath();
        if ($realPath === false || ! is_file($realPath)) {
            throw new InvalidArgumentException('Uploaded document file is unreadable.');
        }

        $mimeType = $this->detectRealMimeType($realPath);

        if (in_array($mimeType, self::ALLOWED_MIME_TYPES, true)) {
            $processed = $this->store($file, $orgId, MediaPreset::Document);

            return $processed->path;
        }

        if ($mimeType === 'application/pdf') {
            $size = filesize($realPath);
            if ($size === false || $size <= 0 || $size > self::MAX_PDF_BYTES) {
                throw new InvalidArgumentException('PDF document exceeds maximum allowed size (10 MB).');
            }

            $header = file_get_contents($realPath, false, null, 0, 5);
            if ($header !== '%PDF-') {
                throw new InvalidArgumentException('Invalid PDF file signature.');
            }

            $contents = file_get_contents($realPath);
            if ($contents === false) {
                throw new InvalidArgumentException('Unable to read uploaded PDF document.');
            }

            $safeFolder = preg_replace('/[^a-z0-9_-]/', '', strtolower($pdfSubfolder)) ?: 'doc';
            $ulid = strtolower((string) Str::ulid());
            $path = sprintf('orgs/%d/%s/%s.pdf', $orgId, $safeFolder, $ulid);

            Storage::disk(MediaPreset::Document->disk())->put($path, $contents);

            return $path;
        }

        throw new InvalidArgumentException('Document attachment must be a valid PDF, JPG, PNG, or WebP file.');
    }

    public function deleteMedia(string $disk, ?string $path, int $orgId): void
    {
        if ($path === null || $path === '' || str_contains($path, '..')) {
            return;
        }

        $expectedPrefix = sprintf('orgs/%d/', $orgId);
        if (! str_starts_with($path, $expectedPrefix)) {
            return;
        }

        $storage = Storage::disk($disk);
        $candidates = [$path];

        if (str_ends_with($path, '.webp')) {
            $stem = substr($path, 0, -5);
            $candidates[] = $stem.'.png';
            $candidates[] = $stem.'_thumb.webp';
        }

        foreach ($candidates as $candidate) {
            if ($storage->exists($candidate)) {
                $storage->delete($candidate);
            }
        }
    }

    private function detectRealMimeType(string $realPath): string
    {
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $detected = $finfo->file($realPath);

        return is_string($detected) ? $detected : '';
    }

    private function decodeImage(string $realPath, string $mimeType): GdImage
    {
        $image = match ($mimeType) {
            'image/jpeg' => @imagecreatefromjpeg($realPath),
            'image/png' => @imagecreatefrompng($realPath),
            'image/webp' => @imagecreatefromwebp($realPath),
            default => false,
        };

        if (! $image instanceof GdImage) {
            throw new RuntimeException('Failed to decode uploaded image.');
        }

        if (! imageistruecolor($image)) {
            imagepalettetotruecolor($image);
        }

        imagealphablending($image, true);
        imagesavealpha($image, true);

        return $image;
    }

    private function applyExifOrientation(GdImage $image, string $realPath): GdImage
    {
        if (! function_exists('exif_read_data')) {
            return $image;
        }

        $exif = @exif_read_data($realPath);
        if (! is_array($exif) || ! isset($exif['Orientation'])) {
            return $image;
        }

        $angle = match ((int) $exif['Orientation']) {
            3 => 180,
            6 => 270,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, 0);

        return $rotated instanceof GdImage ? $rotated : $image;
    }

    private function scaleDown(GdImage $source, int $maxWidth, int $maxHeight): GdImage
    {
        $sourceWidth = imagesx($source);
        $sourceHeight = imagesy($source);

        $ratio = min($maxWidth / $sourceWidth, $maxHeight / $sourceHeight, 1.0);
        $targetWidth = max(1, (int) round($sourceWidth * $ratio));
        $targetHeight = max(1, (int) round($sourceHeight * $ratio));

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);

        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);

        if ($transparent !== false) {
            imagefilledrectangle($canvas, 0, 0, $targetWidth, $targetHeight, $transparent);
        }

        imagecopyresampled(
            $canvas,
            $source,
            0,
            0,
            0,
            0,
            $targetWidth,
            $targetHeight,
            $sourceWidth,
            $sourceHeight,
        );

        return $canvas;
    }

    private function encodeWebp(GdImage $image, int $quality): string
    {
        ob_start();
        $ok = imagewebp($image, null, $quality);
        $bytes = ob_get_clean();

        if (! $ok || ! is_string($bytes) || $bytes === '') {
            throw new RuntimeException('Failed to encode WebP image.');
        }

        return $bytes;
    }

    private function encodePng(GdImage $image): string
    {
        ob_start();
        $ok = imagepng($image, null, 6);
        $bytes = ob_get_clean();

        if (! $ok || ! is_string($bytes) || $bytes === '') {
            throw new RuntimeException('Failed to encode PNG fallback image.');
        }

        return $bytes;
    }
}
