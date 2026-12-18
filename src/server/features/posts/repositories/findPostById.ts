import { eq } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { postMedia, postTags, posts, tags } from '@/server/libs/database/schema';
import type { Post } from '@/shared/posts';
import { hydratePosts } from '../utils/hydratePosts';

export type FindPostById = (id: string) => Promise<Post | undefined>;

export function createFindPostById(db: DatabaseClient): FindPostById {
  return async function findPostById(id) {
    const postRows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    if (postRows.length === 0) {
      return undefined;
    }

    const [mediaRows, tagRows] = await Promise.all([
      db.select().from(postMedia).where(eq(postMedia.postId, id)),
      db
        .select({
          postId: postTags.postId,
          id: tags.id,
          name: tags.name,
          slug: tags.slug,
        })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(eq(postTags.postId, id)),
    ]);

    return hydratePosts(postRows, mediaRows, tagRows)[0];
  };
}
