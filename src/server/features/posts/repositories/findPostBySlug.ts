import { and, eq } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { postMedia, postTags, posts, tags } from '@/server/libs/database/schema';
import type { Post } from '@/shared/posts';
import { hydratePosts } from '../utils/hydratePosts';

export interface FindPostBySlugOptions {
  includeDrafts?: boolean;
}

export type FindPostBySlug = (
  slug: string,
  options?: FindPostBySlugOptions,
) => Promise<Post | undefined>;

export function createFindPostBySlug(db: DatabaseClient): FindPostBySlug {
  return async function findPostBySlug(slug, options = {}) {
    const condition = options.includeDrafts
      ? eq(posts.slug, slug)
      : and(eq(posts.slug, slug), eq(posts.status, 'published'));

    const postRows = await db.select().from(posts).where(condition).limit(1);
    const post = postRows[0];
    if (!post) {
      return undefined;
    }

    const [mediaRows, tagRows] = await Promise.all([
      db.select().from(postMedia).where(eq(postMedia.postId, post.id)),
      db
        .select({
          postId: postTags.postId,
          id: tags.id,
          name: tags.name,
          slug: tags.slug,
        })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(eq(postTags.postId, post.id)),
    ]);

    return hydratePosts(postRows, mediaRows, tagRows)[0];
  };
}
