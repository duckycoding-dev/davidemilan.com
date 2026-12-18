import { eq, inArray } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { postMedia, postTags, posts, tags } from '@/server/libs/database/schema';
import type { Post } from '@/shared/posts';
import type { NewMediaAttachmentRecord, NormalizedTagInput, PostRecord } from '../types/posts';
import { hydratePosts } from '../utils/hydratePosts';

export interface InsertPostData {
  post: PostRecord;
  media: readonly NewMediaAttachmentRecord[];
  tags: readonly NormalizedTagInput[];
}

export type InsertPost = (data: InsertPostData) => Promise<Post>;

export function createInsertPost(db: DatabaseClient): InsertPost {
  return async function insertPost(data) {
    const { post, media, tags: tagInputs } = data;

    await db.insert(posts).values({
      id: post.id,
      slug: post.slug,
      title: post.title,
      bodyMd: post.bodyMd,
      bodyHtml: post.bodyHtml,
      excerpt: post.excerpt,
      linkUrl: post.linkUrl,
      linkTitle: post.linkTitle,
      status: post.status,
      publishedAt: post.publishedAt,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    });

    if (media.length > 0) {
      await db.insert(postMedia).values(
        media.map((item) => ({
          id: item.id,
          postId: post.id,
          r2Key: item.r2Key,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          width: item.width,
          height: item.height,
          alt: item.alt,
          position: item.position,
          createdAt: post.createdAt,
        })),
      );
    }

    const resolvedTags: Array<{ postId: string; id: string; name: string; slug: string }> = [];
    if (tagInputs.length > 0) {
      const slugs = tagInputs.map((t) => t.slug);
      const existingTags = await db.select().from(tags).where(inArray(tags.slug, slugs));
      const existingBySlug = new Map(existingTags.map((row) => [row.slug, row]));

      for (const tagInput of tagInputs) {
        let tagRow = existingBySlug.get(tagInput.slug);
        if (!tagRow) {
          const newId = crypto.randomUUID();
          await db
            .insert(tags)
            .values({
              id: newId,
              name: tagInput.name,
              slug: tagInput.slug,
              createdAt: post.createdAt,
            })
            .onConflictDoNothing();

          const fetched = await db.select().from(tags).where(eq(tags.slug, tagInput.slug)).limit(1);
          tagRow = fetched[0];
        }

        if (tagRow) {
          await db
            .insert(postTags)
            .values({ postId: post.id, tagId: tagRow.id })
            .onConflictDoNothing();
          resolvedTags.push({
            postId: post.id,
            id: tagRow.id,
            name: tagRow.name,
            slug: tagRow.slug,
          });
        }
      }
    }

    const hydrated = hydratePosts(
      [post],
      media.map((item) => ({ ...item, postId: post.id })),
      resolvedTags,
    );

    const created = hydrated[0];
    if (!created) {
      throw new Error('Failed to hydrate inserted post');
    }

    return created;
  };
}
