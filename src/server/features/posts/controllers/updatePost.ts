import {
  ConflictError,
  EntityNotFoundError,
  ValidationError,
} from '@/server/libs/errors/domain-errors';
import { extractExcerpt, normalizeTagInput, renderSafeMarkdown, slugify } from '@/shared/markdown';
import { UpdatePostInputSchema } from '@/shared/posts';
import type { Post } from '@/shared/posts';
import type { FindPostById } from '../repositories/findPostById';
import type { FindPostBySlug } from '../repositories/findPostBySlug';
import type { UpdatePostRecord } from '../repositories/updatePost';

export interface UpdatePostDeps {
  findPostById: FindPostById;
  findPostBySlug: FindPostBySlug;
  updatePostRecord: UpdatePostRecord;
  removeMedia: (r2Key: string) => Promise<void>;
  generateId?: () => string;
  now?: () => Date;
}

export type UpdatePost = (id: string, rawInput: unknown) => Promise<Post>;

export function createUpdatePost(deps: UpdatePostDeps): UpdatePost {
  const generateId = deps.generateId ?? (() => crypto.randomUUID());
  const getNow = deps.now ?? (() => new Date());

  return async function updatePost(id, rawInput) {
    const parsed = UpdatePostInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError('Invalid post update payload', {
        details: parsed.error.issues,
      });
    }

    const existing = await deps.findPostById(id);
    if (!existing) {
      throw new EntityNotFoundError('Post', id);
    }

    const input = parsed.data;
    const now = getNow();

    let nextSlug: string | undefined;
    if (input.slug !== undefined) {
      const normalized = slugify(input.slug, 100);
      if (!normalized) {
        throw new ValidationError('Slug must contain alphanumeric characters');
      }
      if (normalized !== existing.slug) {
        const collision = await deps.findPostBySlug(normalized, { includeDrafts: true });
        if (collision && collision.id !== id) {
          throw new ConflictError(`Slug "${normalized}" is already in use`, {
            showToClient: true,
          });
        }
      }
      nextSlug = normalized;
    }

    let nextPublishedAt: Date | null | undefined;
    if (input.status === 'published' && existing.publishedAt === null) {
      nextPublishedAt = now;
    } else if (input.status === 'draft') {
      nextPublishedAt = null;
    }

    const result = await deps.updatePostRecord({
      id,
      slug: nextSlug,
      title: input.title,
      bodyMd: input.bodyMd,
      bodyHtml: input.bodyMd !== undefined ? renderSafeMarkdown(input.bodyMd) : undefined,
      excerpt: input.bodyMd !== undefined ? extractExcerpt(input.bodyMd) || null : undefined,
      linkUrl: input.linkUrl,
      linkTitle: input.linkTitle,
      status: input.status,
      publishedAt: nextPublishedAt,
      updatedAt: now,
      tags: input.tags !== undefined ? normalizeTagInput(input.tags) : undefined,
      media:
        input.media !== undefined
          ? input.media.map((item, position) => ({
              id: generateId(),
              r2Key: item.r2Key,
              mimeType: item.mimeType,
              sizeBytes: item.sizeBytes,
              width: item.width,
              height: item.height,
              alt: item.alt,
              position,
            }))
          : undefined,
    });

    if (!result) {
      throw new EntityNotFoundError('Post', id);
    }

    if (result.removedR2Keys.length > 0) {
      await Promise.allSettled(result.removedR2Keys.map((key) => deps.removeMedia(key)));
    }

    return result.post;
  };
}
