import { removeMedia } from '@/server/features/media/server/removeMedia';
import { createDatabaseClient } from '@/server/libs/database/client';
import type { Post } from '@/shared/posts';
import { createUpdatePost } from '../controllers/updatePost';
import { createFindPostById } from '../repositories/findPostById';
import { createFindPostBySlug } from '../repositories/findPostBySlug';
import { createUpdatePostRecord } from '../repositories/updatePost';

export async function updatePost(
  d1: D1Database,
  mediaBucket: R2Bucket,
  id: string,
  rawInput: unknown,
): Promise<Post> {
  const db = createDatabaseClient(d1);
  const execute = createUpdatePost({
    findPostById: createFindPostById(db),
    findPostBySlug: createFindPostBySlug(db),
    updatePostRecord: createUpdatePostRecord(db),
    removeMedia: (r2Key) => removeMedia(mediaBucket, r2Key),
  });
  return execute(id, rawInput);
}
