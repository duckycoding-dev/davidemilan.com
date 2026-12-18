import { ALLOWED_MEDIA_MIME_TYPES, buildMediaPublicUrl } from '@/shared/media';
import type { AllowedMediaMimeType, MediaAttachment } from '@/shared/media';
import type { Post, Tag } from '@/shared/posts';
import type { PostMediaRecord, PostRecord, PostTagRecord } from '../types/posts';

function isAllowedMimeType(mimeType: string): mimeType is AllowedMediaMimeType {
  return (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(mimeType);
}

export function hydratePosts(
  postRows: readonly PostRecord[],
  mediaRows: readonly PostMediaRecord[],
  tagRows: readonly PostTagRecord[],
): Post[] {
  const mediaByPostId = new Map<string, MediaAttachment[]>();
  for (const media of mediaRows) {
    if (!isAllowedMimeType(media.mimeType)) {
      continue;
    }
    const list = mediaByPostId.get(media.postId) ?? [];
    list.push({
      id: media.id,
      r2Key: media.r2Key,
      url: buildMediaPublicUrl(media.r2Key),
      mimeType: media.mimeType,
      sizeBytes: media.sizeBytes,
      width: media.width,
      height: media.height,
      alt: media.alt,
      position: media.position,
    });
    mediaByPostId.set(media.postId, list);
  }

  for (const list of mediaByPostId.values()) {
    list.sort((a, b) => a.position - b.position);
  }

  const tagsByPostId = new Map<string, Tag[]>();
  for (const tag of tagRows) {
    const list = tagsByPostId.get(tag.postId) ?? [];
    list.push({
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
    });
    tagsByPostId.set(tag.postId, list);
  }

  return postRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    bodyMd: row.bodyMd,
    bodyHtml: row.bodyHtml,
    excerpt: row.excerpt,
    linkUrl: row.linkUrl,
    linkTitle: row.linkTitle,
    status: row.status,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    tags: tagsByPostId.get(row.id) ?? [],
    media: mediaByPostId.get(row.id) ?? [],
  }));
}
