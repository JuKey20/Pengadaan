import type { ImgHTMLAttributes, ReactNode } from 'react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

type OptimizedImageProps = Omit<
    ImgHTMLAttributes<HTMLImageElement>,
    | 'src'
    | 'alt'
    | 'width'
    | 'height'
    | 'loading'
    | 'fetchPriority'
    | 'decoding'
> & {
    src: string;
    alt: string;
    width: number;
    height: number;
    /** Set true ONLY for the primary above-the-fold LCP image. Never combine with lazy loading. */
    priority?: boolean;
    fallback?: ReactNode;
};

export function OptimizedImage({
    src,
    alt,
    width,
    height,
    priority = false,
    fallback,
    className,
    onError,
    ...rest
}: OptimizedImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const hasFailed = failedSrc === src;

    if (hasFailed) {
        if (fallback !== undefined) {
            return <>{fallback}</>;
        }

        return (
            <div
                role="img"
                aria-label={alt}
                style={{ width, height }}
                className={cn(
                    'flex items-center justify-center rounded-md border border-border bg-muted text-xs text-muted-foreground',
                    className,
                )}
            >
                {alt}
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={priority ? 'high' : undefined}
            className={className}
            onError={(event) => {
                setFailedSrc(src);
                onError?.(event);
            }}
            {...rest}
        />
    );
}
