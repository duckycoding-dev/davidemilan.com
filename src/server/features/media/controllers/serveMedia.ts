import { ValidationError } from '@/server/libs/errors/domain-errors';
import type { GetMediaObject, StoredMediaObject } from '../services/getMediaObject';

export interface ServeMediaDeps {
  getMediaObject: GetMediaObject;
}

export type ServeMedia = (r2Key: string) => Promise<StoredMediaObject | undefined>;

const SAFE_R2_KEY_PATTERN = /^[a-zA-Z0-9/_-]+\.[a-z0-9]+$/;

export function createServeMedia(deps: ServeMediaDeps): ServeMedia {
  return async function serveMedia(r2Key) {
    const normalized = r2Key.replace(/^\/+/, '');
    if (!normalized || normalized.includes('..') || !SAFE_R2_KEY_PATTERN.test(normalized)) {
      throw new ValidationError('Invalid media key');
    }

    return deps.getMediaObject(normalized);
  };
}
