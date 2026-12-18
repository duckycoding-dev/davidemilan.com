import { ValidationError } from '@/server/libs/errors/domain-errors';
import type { DeleteMediaObject } from '../services/deleteMediaObject';

export interface RemoveMediaDeps {
  deleteMediaObject: DeleteMediaObject;
}

export type RemoveMedia = (r2Key: string) => Promise<void>;

const SAFE_R2_KEY_PATTERN = /^[a-zA-Z0-9/_-]+\.[a-z0-9]+$/;

export function createRemoveMedia(deps: RemoveMediaDeps): RemoveMedia {
  return async function removeMedia(r2Key) {
    const normalized = r2Key.replace(/^\/+/, '');
    if (!normalized || normalized.includes('..') || !SAFE_R2_KEY_PATTERN.test(normalized)) {
      throw new ValidationError('Invalid media key');
    }

    await deps.deleteMediaObject(normalized);
  };
}
