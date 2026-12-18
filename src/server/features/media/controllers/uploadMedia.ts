import {
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
  ValidationError,
} from '@/server/libs/errors/domain-errors';
import { ALLOWED_MEDIA_MIME_TYPES, MAX_MEDIA_BYTES, buildMediaPublicUrl } from '@/shared/media';
import type { AllowedMediaMimeType, UploadMediaResponse } from '@/shared/media';
import type { PutMediaObject } from '../services/putMediaObject';

const MIME_TO_EXT: Record<AllowedMediaMimeType, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/avif': 'avif',
};

function isAllowedMimeType(mimeType: string): mimeType is AllowedMediaMimeType {
  return (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(mimeType);
}

export interface UploadMediaDeps {
  putMediaObject: PutMediaObject;
  generateId?: () => string;
  now?: () => Date;
}

export interface UploadMediaInput {
  bytes: ArrayBuffer;
  mimeType: string;
  width: number;
  height: number;
}

export type UploadMedia = (input: UploadMediaInput) => Promise<UploadMediaResponse>;

export function createUploadMedia(deps: UploadMediaDeps): UploadMedia {
  const generateId = deps.generateId ?? (() => crypto.randomUUID());
  const getNow = deps.now ?? (() => new Date());

  return async function uploadMedia(input) {
    if (!isAllowedMimeType(input.mimeType)) {
      throw new UnsupportedMediaTypeError(
        `Unsupported image format "${input.mimeType}". Allowed: ${ALLOWED_MEDIA_MIME_TYPES.join(', ')}`,
      );
    }

    const sizeBytes = input.bytes.byteLength;
    if (sizeBytes === 0) {
      throw new ValidationError('Uploaded image file is empty');
    }

    if (sizeBytes > MAX_MEDIA_BYTES) {
      throw new PayloadTooLargeError(`Image exceeds maximum size of ${MAX_MEDIA_BYTES} bytes`);
    }

    if (
      !Number.isInteger(input.width) ||
      !Number.isInteger(input.height) ||
      input.width <= 0 ||
      input.height <= 0 ||
      input.width > 10_000 ||
      input.height > 10_000
    ) {
      throw new ValidationError('Image width and height must be positive integers up to 10000');
    }

    const now = getNow();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const ext = MIME_TO_EXT[input.mimeType];
    const r2Key = `${year}/${month}/${generateId()}.${ext}`;

    await deps.putMediaObject({
      key: r2Key,
      body: input.bytes,
      contentType: input.mimeType,
    });

    return {
      r2Key,
      url: buildMediaPublicUrl(r2Key),
      mimeType: input.mimeType,
      sizeBytes,
      width: input.width,
      height: input.height,
    };
  };
}
