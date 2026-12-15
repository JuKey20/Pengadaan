<?php

namespace App\Support\Media;

final readonly class ProcessedMedia
{
    public function __construct(
        public string $disk,
        public string $path,
        public ?string $thumbPath,
        public ?string $pdfPath,
        public string $mimeType,
        public int $width,
        public int $height,
        public int $sizeBytes,
    ) {}
}
