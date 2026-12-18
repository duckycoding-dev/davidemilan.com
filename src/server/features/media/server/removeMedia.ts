import { createRemoveMedia } from '../controllers/removeMedia';
import { createDeleteMediaObject } from '../services/deleteMediaObject';

export async function removeMedia(bucket: R2Bucket, r2Key: string): Promise<void> {
  const execute = createRemoveMedia({
    deleteMediaObject: createDeleteMediaObject(bucket),
  });
  await execute(r2Key);
}
