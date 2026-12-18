import { and, desc, eq, inArray } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { postMedia, postTags, posts, tags } from '@/server/libs/database/schema';
import type { Post } from '@/shared/posts';
import { hydratePosts } from '../utils/hydratePosts';

export interface ListPostsQuery {
  includeDrafts?: boolean;
  tagSlug?: string;
  page: number;
  pageSize: number;
}

export interface ListPostsPage {
  posts: Post[];
  hasMore: boolean;
}

export type ListPostsRecords = (query: ListPostsQuery) => Promise<ListPostsPage>;

export function createListPostsRecords(db: DatabaseClient): ListPostsRecords {
  return async function listPostsRecords(query) {
    const offset = (query.page - 1) * query.pageSize;
    const limitPlusOne = query.pageSize + 1;

    let postRows;

    if (query.tagSlug) {
      const condition = query.includeDrafts
        ? eq(tags.slug, query.tagSlug)
        : and(eq(tags.slug, query.tagSlug), eq(posts.status, 'published'));

      const joined = await db
        .select({ post: posts })
        .from(posts)
        .innerJoin(postTags, eq(posts.id, postTags.postId))
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(condition)
        .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
        .limit(limitPlusOne)
        .offset(offset);

      postRows = joined.map((row) => row.post);
    } else if (query.includeDrafts) {
      postRows = await db
        .select()
        .from(posts)
        .orderBy(desc(posts.createdAt))
        .limit(limitPlusOne)
        .offset(offset);
    } else {
      postRows = await db
        .select()
        .from(posts)
        .where(eq(posts.status, 'published'))
        .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
        .limit(limitPlusOne)
        .offset(offset);
    }

    const hasMore = postRows.length > query.pageSize;
    const pageRows = hasMore ? postRows.slice(0, query.pageSize) : postRows;

    if (pageRows.length === 0) {
      return { posts: [], hasMore: false };
    }

    const postIds = pageRows.map((row) => row.id);
    const [mediaRows, tagRows] = await Promise.all([
      db.select().from(postMedia).where(inArray(postMedia.postId, postIds)),
      db
        .select({
          postId: postTags.postId,
          id: tags.id,
          name: tags.name,
          slug: tags.slug,
        })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(inArray(postTags.postId, postIds)),
    ]);

    return {
      posts: hydratePosts(pageRows, mediaRows, tagRows),
      hasMore,
    };
  };
}
