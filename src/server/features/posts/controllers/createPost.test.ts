import { describe, expect, it, vi } from 'vitest';

import { ConflictError, ValidationError } from '@/server/libs/errors/domain-errors';
import { createCreatePost } from './createPost';

describe('createPost', () => {
  it('rejects empty post body with ValidationError', async () => {
    const insertPost = vi.fn();
    const createPost = createCreatePost({
      insertPost,
      findPostBySlug: vi.fn().mockResolvedValue(undefined),
    });

    await expect(createPost({ bodyMd: '   ' })).rejects.toThrow(ValidationError);
    expect(insertPost).not.toHaveBeenCalled();
  });

  it('rejects duplicate explicit slug with ConflictError', async () => {
    const insertPost = vi.fn();
    const createPost = createCreatePost({
      insertPost,
      findPostBySlug: vi.fn().mockResolvedValue({ id: 'existing' }),
    });

    await expect(createPost({ bodyMd: 'Ciao mondo', slug: 'already-taken' })).rejects.toThrow(ConflictError);
    expect(insertPost).not.toHaveBeenCalled();
  });

  it('renders sanitized HTML, extracts excerpt, deduplicates tags, and sets publishedAt', async () => {
    const fixedNow = new Date('2026-12-18T10:00:00.000Z');
    const insertPost = vi.fn().mockImplementation(async (data) => ({
      ...data.post,
      publishedAt: data.post.publishedAt?.toISOString() ?? null,
      createdAt: data.post.createdAt.toISOString(),
      updatedAt: data.post.updatedAt.toISOString(),
      tags: [],
      media: [],
    }));

    const createPost = createCreatePost({
      insertPost,
      findPostBySlug: vi.fn().mockResolvedValue(undefined),
      generateId: () => 'post-123456',
      now: () => fixedNow,
    });

    await createPost({
      title: 'Primo pensiero',
      bodyMd: 'Ciao **mondo** <script>alert(1)</script>',
      status: 'published',
      tags: ['Pensieri', 'pensieri', 'Web'],
    });

    expect(insertPost).toHaveBeenCalledTimes(1);
    const inserted = insertPost.mock.calls[0]?.[0];
    expect(inserted.post.slug).toBe('primo-pensiero');
    expect(inserted.post.bodyHtml).toContain('<strong>mondo</strong>');
    expect(inserted.post.bodyHtml).not.toContain('<script>');
    expect(inserted.post.publishedAt).toEqual(fixedNow);
    expect(inserted.tags).toEqual([
      { name: 'Pensieri', slug: 'pensieri' },
      { name: 'Web', slug: 'web' },
    ]);
  });

  it('appends short id suffix when auto-generated slug already exists', async () => {
    const insertPost = vi.fn().mockImplementation(async (data) => ({
      ...data.post,
      publishedAt: null,
      createdAt: data.post.createdAt.toISOString(),
      updatedAt: data.post.updatedAt.toISOString(),
      tags: [],
      media: [],
    }));

    const createPost = createCreatePost({
      insertPost,
      findPostBySlug: vi.fn().mockResolvedValue({ id: 'other' }),
      generateId: () => 'abcdef999',
      now: () => new Date('2026-12-18T10:00:00.000Z'),
    });

    await createPost({
      title: 'Ciao',
      bodyMd: 'Testo breve',
      status: 'draft',
    });

    const inserted = insertPost.mock.calls[0]?.[0];
    expect(inserted.post.slug).toBe('ciao-abcdef');
    expect(inserted.post.publishedAt).toBeNull();
  });
});
