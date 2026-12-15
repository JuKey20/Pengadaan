export type ImageCompressionPreset = 'logo' | 'doc' | 'thumb';

export const MAX_TOTAL_UPLOAD_BYTES = 25 * 1024 * 1024;
export const MAX_UPLOAD_FILES = 5;
export const MAX_SINGLE_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const PRESET_CONFIG: Record<
    ImageCompressionPreset,
    { maxWidth: number; maxHeight: number; quality: number }
> = {
    logo: { maxWidth: 512, maxHeight: 256, quality: 0.88 },
    doc: { maxWidth: 1600, maxHeight: 1600, quality: 0.82 },
    thumb: { maxWidth: 512, maxHeight: 512, quality: 0.8 },
};

export type CompressedImageResult = {
    file: File;
    originalBytes: number;
    compressedBytes: number;
    width: number;
    height: number;
};

export function formatByteSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateUploadBatch(
    files: File[],
    options?: { allowPdf?: boolean },
): string | null {
    if (files.length === 0) {
        return 'no_files';
    }

    if (files.length > MAX_UPLOAD_FILES) {
        return 'too_many_files';
    }

    let totalBytes = 0;

    for (const file of files) {
        totalBytes += file.size;

        const isAllowedImage = ALLOWED_IMAGE_TYPES.has(file.type);
        const isAllowedPdf =
            options?.allowPdf === true && file.type === 'application/pdf';

        if (!isAllowedImage && !isAllowedPdf) {
            return 'unsupported_type';
        }
    }

    if (totalBytes > MAX_TOTAL_UPLOAD_BYTES) {
        return 'batch_too_large';
    }

    return null;
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(img);
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Failed to decode image file.'));
        };

        img.src = objectUrl;
    });
}

function canvasToWebpBlob(
    canvas: HTMLCanvasElement,
    quality: number,
): Promise<Blob | null> {
    return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
    });
}

export async function compressImageBeforeUpload(
    file: File,
    preset: ImageCompressionPreset,
): Promise<CompressedImageResult> {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        throw new Error('Unsupported image format.');
    }

    const config = PRESET_CONFIG[preset];
    const image = await loadHtmlImage(file);
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;

    const ratio = Math.min(
        config.maxWidth / sourceWidth,
        config.maxHeight / sourceHeight,
        1,
    );
    const targetWidth = Math.max(1, Math.round(sourceWidth * ratio));
    const targetHeight = Math.max(1, Math.round(sourceHeight * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (ctx === null) {
        return {
            file,
            originalBytes: file.size,
            compressedBytes: file.size,
            width: sourceWidth,
            height: sourceHeight,
        };
    }

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

    const blob = await canvasToWebpBlob(canvas, config.quality);

    if (blob === null || blob.type !== 'image/webp') {
        return {
            file,
            originalBytes: file.size,
            compressedBytes: file.size,
            width: targetWidth,
            height: targetHeight,
        };
    }

    const shouldKeepOriginal =
        file.type === 'image/webp' && ratio === 1 && blob.size >= file.size;

    if (shouldKeepOriginal) {
        return {
            file,
            originalBytes: file.size,
            compressedBytes: file.size,
            width: targetWidth,
            height: targetHeight,
        };
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
    const compressedFile = new File([blob], `${baseName}.webp`, {
        type: 'image/webp',
        lastModified: Date.now(),
    });

    return {
        file: compressedFile,
        originalBytes: file.size,
        compressedBytes: compressedFile.size,
        width: targetWidth,
        height: targetHeight,
    };
}
