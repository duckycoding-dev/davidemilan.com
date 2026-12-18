import { ConflictError, ValidationError } from '@/server/libs/errors/domain-errors';
import { extractExcerpt, normalizeTagInput, renderSafeMarkdown, slugify } from '@/shared/markdown';
import { CreatePostInputSchema } from '@/shared/posts';
import type { Post } from '@/shared/posts';
import type { FindPostBySlug } from '../repositories/findPostBySlug';
import type { InsertPost } from '../repositories/insertPost';

export interface CreatePostDeps {
  insertPost: InsertPost;
  findPostBySlug: FindPostBySlug;
  generateId?: () => string;
  now?: () => Date;
}

export type CreatePost = (rawInput: unknown) => Promise<Post>;

function buildDefaultSlug(title: string | undefined, excerpt: string, now: Date): string {
  const base = slugify(title ?? excerpt.slice(0, 60), 60);
  if (base.length >= 3) {
    return base;
  }
  const stamp = now.toISOString().slice(0, 10);
  return `note-${stamp}`;
}

export function createCreatePost(deps: CreatePostDeps): CreatePost {
  const generateId = deps.generateId ?? (() => crypto.randomUUID());
  const getNow = deps.now ?? (() => new Date());

  return async function createPost(rawInput) {
    const parsed = CreatePostInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError('Invalid post payload', {
        details: parsed.error.issues,
      });
    }

    const input = parsed.data;
    const now = getNow();
    const id = generateId();
    const bodyHtml = renderSafeMarkdown(input.bodyMd);
    const excerpt = extractExcerpt(input.bodyMd);

    let slug: string;
    if (input.slug) {
      const normalizedSlug = slugify(input.slug, 100);
      if (!normalizedSlug) {
        throw new ValidationError('Slug must contain alphanumeric characters');
      }
      const existing = await deps.findPostBySlug(normalizedSlug, { includeDrafts: true });
      if (existing) {
        throw new ConflictError(`Slug "${normalizedSlug}" is already in use`, {
          showToClient: true,
        });
      }
      slug = normalizedSlug;
    } else {
      const candidate = buildDefaultSlug(input.title, excerpt, now);
      const existing = await deps.findPostBySlug(candidate, { includeDrafts: true });
      slug = existing ? `${candidate}-${id.slice(0, 6)}` : candidate;
    }

    const normalizedTags = normalizeTagInput(input.tags);
    const media = input.media.map((item, position) => ({
      id: generateId(),
      r2Key: item.r2Key,
      mimeType: item.mimeType,
      sizeBytes: item.sizeBytes,
      width: item.width,
      height: item.height,
      alt: item.alt,
      position,
    }));

    return deps.insertPost({
      post: {
        id,
        slug,
        title: input.title ?? null,
        bodyMd: input.bodyMd,
        bodyHtml,
        excerpt: excerpt || null,
        linkUrl: input.linkUrl ?? null,
        linkTitle: input.linkTitle ?? null,
        status: input.status,
        publishedAt: input.status === 'published' ? now : null,
        createdAt: now,
        updatedAt: now,
      },
      media,
      tags: normalizedTags,
    });
  };
}
