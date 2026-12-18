import type { AllowedMediaMimeType } from '@/shared/media';

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface OptimizeImageOptions {
  maxEdge?: number;
  quality?: number;
}

export interface OptimizedImageResult {
  file: File;
  width: number;
  height: number;
  mimeType: AllowedMediaMimeType;
  originalBytes: number;
  compressedBytes: number;
}

export function computeResizedDimensions(
  width: number,
  height: number,
  maxEdge = 1600,
): ImageDimensions {
  if (width <= 0 || height <= 0) {
    throw new Error('Image dimensions must be positive');
  }

  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width: Math.round(width), height: Math.round(height) };
  }

  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function encodeCanvas(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  quality: number,
): Promise<{ blob: Blob; mimeType: AllowedMediaMimeType }> {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(bitmap, 0, 0, width, height);
      try {
        const webpBlob = await canvas.convertToBlob({ type: 'image/webp', quality });
        if (webpBlob.type === 'image/webp') {
          return { blob: webpBlob, mimeType: 'image/webp' };
        }
      } catch {
        // Fall through to JPEG encoding if WebP is unsupported
      }
      const jpegBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
      return { blob: jpegBlob, mimeType: 'image/jpeg' };
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);

  const webpBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', quality);
  });
  if (webpBlob && webpBlob.type === 'image/webp') {
    return { blob: webpBlob, mimeType: 'image/webp' };
  }

  const jpegBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', quality);
  });
  if (!jpegBlob) {
    throw new Error('Failed to compress image on canvas');
  }
  return { blob: jpegBlob, mimeType: 'image/jpeg' };
}

/**
 * Resizes and compresses an image file directly in the browser to WebP (with JPEG fallback)
 * so Cloudflare Workers stay well under free-tier CPU limits and uploads stay fast on mobile.
 */
export async function optimizeImageOnClient(
  inputFile: File,
  options: OptimizeImageOptions = {},
): Promise<OptimizedImageResult> {
  const maxEdge = options.maxEdge ?? 1600;
  const quality = options.quality ?? 0.84;

  const bitmap = await createImageBitmap(inputFile);
  try {
    const { width, height } = computeResizedDimensions(bitmap.width, bitmap.height, maxEdge);
    const { blob, mimeType } = await encodeCanvas(bitmap, width, height, quality);
    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
    const baseName = inputFile.name.replace(/\.[^.]+$/, '') || 'photo';
    const outputFile = new File([blob], `${baseName}.${ext}`, { type: mimeType });

    return {
      file: outputFile,
      width,
      height,
      mimeType,
      originalBytes: inputFile.size,
      compressedBytes: outputFile.size,
    };
  } finally {
    bitmap.close();
  }
}
