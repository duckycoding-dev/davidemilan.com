import { eq, inArray } from 'drizzle-orm';

import type { DatabaseClient } from '@/server/libs/database/client';
import { postMedia, postTags, posts, tags } from '@/server/libs/database/schema';
import type { Post, PostStatus } from '@/shared/posts';
import type { NewMediaAttachmentRecord, NormalizedTagInput } from '../types/posts';
import { hydratePosts } from '../utils/hydratePosts';

export interface UpdatePostRecordData {
  id: string;
  slug?: string;
  title?: string | null;
  bodyMd?: string;
  bodyHtml?: string;
  excerpt?: string | null;
  linkUrl?: string | null;
  linkTitle?: string | null;
  status?: PostStatus;
  publishedAt?: Date | null;
  updatedAt: Date;
  media?: readonly NewMediaAttachmentRecord[];
  tags?: readonly NormalizedTagInput[];
}

export interface UpdatePostRepositoryResult {
  post: Post;
  removedR2Keys: string[];
}

export type UpdatePostRecord = (
  data: UpdatePostRecordData,
) => Promise<UpdatePostRepositoryResult | undefined>;

export function createUpdatePostRecord(db: DatabaseClient): UpdatePostRecord {
  return async function updatePostRecord(data) {
    const existingRows = await db.select().from(posts).where(eq(posts.id, data.id)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      return undefined;
    }

    const nextPost = {
      id: existing.id,
      slug: data.slug ?? existing.slug,
      title: data.title !== undefined ? data.title : existing.title,
      bodyMd: data.bodyMd ?? existing.bodyMd,
      bodyHtml: data.bodyHtml ?? existing.bodyHtml,
      excerpt: data.excerpt !== undefined ? data.excerpt : existing.excerpt,
      linkUrl: data.linkUrl !== undefined ? data.linkUrl : existing.linkUrl,
      linkTitle: data.linkTitle !== undefined ? data.linkTitle : existing.linkTitle,
      status: data.status ?? existing.status,
      publishedAt: data.publishedAt !== undefined ? data.publishedAt : existing.publishedAt,
      createdAt: existing.createdAt,
      updatedAt: data.updatedAt,
    };

    await db
      .update(posts)
      .set({
        slug: nextPost.slug,
        title: nextPost.title,
        bodyMd: nextPost.bodyMd,
        bodyHtml: nextPost.bodyHtml,
        excerpt: nextPost.excerpt,
        linkUrl: nextPost.linkUrl,
        linkTitle: nextPost.linkTitle,
        status: nextPost.status,
        publishedAt: nextPost.publishedAt,
        updatedAt: nextPost.updatedAt,
      })
      .where(eq(posts.id, data.id));

    const removedR2Keys: string[] = [];

    if (data.media !== undefined) {
      const previousMedia = await db.select().from(postMedia).where(eq(postMedia.postId, data.id));
      const nextKeys = new Set(data.media.map((item) => item.r2Key));
      for (const oldItem of previousMedia) {
        if (!nextKeys.has(oldItem.r2Key)) {
          removedR2Keys.push(oldItem.r2Key);
        }
      }

      await db.delete(postMedia).where(eq(postMedia.postId, data.id));
      if (data.media.length > 0) {
        await db.insert(postMedia).values(
          data.media.map((item) => ({
            id: item.id,
            postId: data.id,
            r2Key: item.r2Key,
            mimeType: item.mimeType,
            sizeBytes: item.sizeBytes,
            width: item.width,
            height: item.height,
            alt: item.alt,
            position: item.position,
            createdAt: data.updatedAt,
          })),
        );
      }
    }

    if (data.tags !== undefined) {
      await db.delete(postTags).where(eq(postTags.postId, data.id));
      if (data.tags.length > 0) {
        const slugs = data.tags.map((t) => t.slug);
        const existingTags = await db.select().from(tags).where(inArray(tags.slug, slugs));
        const existingBySlug = new Map(existingTags.map((row) => [row.slug, row]));

        for (const tagInput of data.tags) {
          let tagRow = existingBySlug.get(tagInput.slug);
          if (!tagRow) {
            const newId = crypto.randomUUID();
            await db
              .insert(tags)
              .values({
                id: newId,
                name: tagInput.name,
                slug: tagInput.slug,
                createdAt: data.updatedAt,
              })
              .onConflictDoNothing();

            const fetched = await db
              .select()
              .from(tags)
              .where(eq(tags.slug, tagInput.slug))
              .limit(1);
            tagRow = fetched[0];
          }

          if (tagRow) {
            await db
              .insert(postTags)
              .values({ postId: data.id, tagId: tagRow.id })
              .onConflictDoNothing();
          }
        }
      }
    }

    const currentMedia = await db.select().from(postMedia).where(eq(postMedia.postId, data.id));
    const currentTags = await db
      .select({
        postId: postTags.postId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(eq(postTags.postId, data.id));

    const hydrated = hydratePosts([nextPost], currentMedia, currentTags)[0];
    if (!hydrated) {
      return undefined;
    }

    return { post: hydrated, removedR2Keys };
  };
}
