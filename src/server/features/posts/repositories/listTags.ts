import { asc, eq } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { postTags, posts, tags } from '@/server/libs/database/schema';
import type { Tag } from '@/shared/posts';

export type ListPublishedTags = () => Promise<Tag[]>;

export function createListPublishedTags(db: DatabaseClient): ListPublishedTags {
  return async function listPublishedTags() {
    const rows = await db
      .selectDistinct({
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(tags)
      .innerJoin(postTags, eq(tags.id, postTags.tagId))
      .innerJoin(posts, eq(postTags.postId, posts.id))
      .where(eq(posts.status, 'published'))
      .orderBy(asc(tags.name));

    return rows;
  };
}
