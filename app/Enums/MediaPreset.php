<?php

namespace App\Enums;

enum MediaPreset: string
{
    case Logo = 'logo';
    case Document = 'doc';
    case Thumbnail = 'thumb';

    public function maxWidth(): int
    {
        return match ($this) {
            self::Logo => 512,
            self::Document => 1600,
            self::Thumbnail => 512,
        };
    }

    public function maxHeight(): int
    {
        return match ($this) {
            self::Logo => 256,
            self::Document => 1600,
            self::Thumbnail => 512,
        };
    }

    public function quality(): int
    {
        return match ($this) {
            self::Logo => 88,
            self::Document => 82,
            self::Thumbnail => 80,
        };
    }

    public function needsPngFallback(): bool
    {
        return $this === self::Logo;
    }

    public function needsThumbnail(): bool
    {
        return $this === self::Document;
    }

    public function thumbnailMaxDimension(): int
    {
        return 400;
    }

    public function thumbnailQuality(): int
    {
        return 75;
    }

    public function disk(): string
    {
        return 'local';
    }
}
