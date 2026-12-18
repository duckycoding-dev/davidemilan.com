import { createServeMedia } from '../controllers/serveMedia';
import { createGetMediaObject } from '../services/getMediaObject';
import type { StoredMediaObject } from '../services/getMediaObject';

export async function serveMedia(
  bucket: R2Bucket,
  r2Key: string,
): Promise<StoredMediaObject | undefined> {
  const execute = createServeMedia({
    getMediaObject: createGetMediaObject(bucket),
  });
  return execute(r2Key);
}
