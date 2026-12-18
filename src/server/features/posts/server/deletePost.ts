import { removeMedia } from '@/server/features/media/server/removeMedia';
import { createDatabaseClient } from '@/server/libs/database/client';
import { createDeletePost } from '../controllers/deletePost';
import type { DeletePostOutput } from '../controllers/deletePost';
import { createDeletePostRecord } from '../repositories/deletePost';

export async function deletePost(
  d1: D1Database,
  mediaBucket: R2Bucket,
  id: string,
): Promise<DeletePostOutput> {
  const db = createDatabaseClient(d1);
  const execute = createDeletePost({
    deletePostRecord: createDeletePostRecord(db),
    removeMedia: (r2Key) => removeMedia(mediaBucket, r2Key),
  });
  return execute(id);
}
