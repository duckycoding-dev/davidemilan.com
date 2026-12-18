import type { UploadMediaResponse } from '@/shared/media';
import { createUploadMedia } from '../controllers/uploadMedia';
import type { UploadMediaInput } from '../controllers/uploadMedia';
import { createPutMediaObject } from '../services/putMediaObject';

export async function uploadMedia(
  bucket: R2Bucket,
  input: UploadMediaInput,
): Promise<UploadMediaResponse> {
  const execute = createUploadMedia({
    putMediaObject: createPutMediaObject(bucket),
  });
  return execute(input);
}
