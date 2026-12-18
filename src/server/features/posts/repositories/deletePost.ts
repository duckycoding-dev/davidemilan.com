import { eq } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { postMedia, posts } from '@/server/libs/database/schema';

export interface DeletePostRecordResult {
  deleted: boolean;
  slug?: string;
  removedR2Keys: string[];
}

export type DeletePostRecord = (id: string) => Promise<DeletePostRecordResult>;

export function createDeletePostRecord(db: DatabaseClient): DeletePostRecord {
  return async function deletePostRecord(id) {
    const existingRows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      return { deleted: false, removedR2Keys: [] };
    }

    const mediaRows = await db.select().from(postMedia).where(eq(postMedia.postId, id));
    const removedR2Keys = mediaRows.map((row) => row.r2Key);

    await db.delete(posts).where(eq(posts.id, id));

    return {
      deleted: true,
      slug: existing.slug,
      removedR2Keys,
    };
  };
}
