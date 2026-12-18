import { describe, expect, it, vi } from 'vitest';

import { PayloadTooLargeError, UnsupportedMediaTypeError, ValidationError } from '@/server/libs/errors/domain-errors';
import { MAX_MEDIA_BYTES } from '@/shared/media';
import { createUploadMedia } from './uploadMedia';

describe('uploadMedia', () => {
  it('validates MIME type and rejects unsupported formats', async () => {
    const putMediaObject = vi.fn();
    const upload = createUploadMedia({ putMediaObject });

    await expect(
      upload({
        bytes: new ArrayBuffer(128),
        mimeType: 'image/svg+xml',
        width: 100,
        height: 100,
      }),
    ).rejects.toThrow(UnsupportedMediaTypeError);

    expect(putMediaObject).not.toHaveBeenCalled();
  });

  it('rejects files exceeding MAX_MEDIA_BYTES', async () => {
    const putMediaObject = vi.fn();
    const upload = createUploadMedia({ putMediaObject });

    await expect(
      upload({
        bytes: new ArrayBuffer(MAX_MEDIA_BYTES + 1),
        mimeType: 'image/webp',
        width: 100,
        height: 100,
      }),
    ).rejects.toThrow(PayloadTooLargeError);

    expect(putMediaObject).not.toHaveBeenCalled();
  });

  it('rejects invalid image dimensions', async () => {
    const upload = createUploadMedia({ putMediaObject: vi.fn() });

    await expect(
      upload({
        bytes: new ArrayBuffer(64),
        mimeType: 'image/webp',
        width: 0,
        height: 100,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('stores valid WebP images under a dated R2 key and returns public metadata', async () => {
    const putMediaObject = vi.fn().mockResolvedValue(undefined);
    const upload = createUploadMedia({
      putMediaObject,
      generateId: () => 'fixed-uuid',
      now: () => new Date('2026-12-18T00:00:00.000Z'),
    });

    const bytes = new ArrayBuffer(256);
    const result = await upload({
      bytes,
      mimeType: 'image/webp',
      width: 1200,
      height: 800,
    });

    expect(result).toEqual({
      r2Key: '2026/12/fixed-uuid.webp',
      url: '/media/2026/12/fixed-uuid.webp',
      mimeType: 'image/webp',
      sizeBytes: 256,
      width: 1200,
      height: 800,
    });
    expect(putMediaObject).toHaveBeenCalledWith({
      key: '2026/12/fixed-uuid.webp',
      body: bytes,
      contentType: 'image/webp',
    });
  });
});
