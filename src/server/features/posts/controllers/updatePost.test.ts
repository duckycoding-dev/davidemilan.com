import { describe, expect, it, vi } from 'vitest';

import { EntityNotFoundError } from '@/server/libs/errors/domain-errors';
import { createUpdatePost } from './updatePost';

describe('updatePost', () => {
  it('throws EntityNotFoundError when post does not exist', async () => {
    const updatePost = createUpdatePost({
      findPostById: vi.fn().mockResolvedValue(undefined),
      findPostBySlug: vi.fn(),
      updatePostRecord: vi.fn(),
      removeMedia: vi.fn(),
    });

    await expect(updatePost('missing', { bodyMd: 'updated' })).rejects.toThrow(EntityNotFoundError);
  });

  it('sets publishedAt when transitioning draft to published and cleans up removed R2 keys', async () => {
    const fixedNow = new Date('2026-12-18T12:00:00.000Z');
    const removeMedia = vi.fn().mockResolvedValue(undefined);
    const updatePostRecord = vi.fn().mockResolvedValue({
      post: {
        id: 'p1',
        slug: 'my-draft',
        title: 'Updated',
        bodyMd: 'Nuovo testo',
        bodyHtml: '<p>Nuovo testo</p>',
        excerpt: 'Nuovo testo',
        linkUrl: null,
        linkTitle: null,
        status: 'published',
        publishedAt: fixedNow.toISOString(),
        createdAt: fixedNow.toISOString(),
        updatedAt: fixedNow.toISOString(),
        tags: [],
        media: [],
      },
      removedR2Keys: ['2026/12/old.webp'],
    });

    const updatePost = createUpdatePost({
      findPostById: vi.fn().mockResolvedValue({
        id: 'p1',
        slug: 'my-draft',
        status: 'draft',
        publishedAt: null,
      }),
      findPostBySlug: vi.fn().mockResolvedValue(undefined),
      updatePostRecord,
      removeMedia,
      now: () => fixedNow,
    });

    const updated = await updatePost('p1', {
      status: 'published',
      bodyMd: 'Nuovo testo',
      media: [],
    });

    expect(updated.status).toBe('published');
    expect(updatePostRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        publishedAt: fixedNow,
        bodyHtml: '<p>Nuovo testo</p>',
      }),
    );
    expect(removeMedia).toHaveBeenCalledWith('2026/12/old.webp');
  });
});
