import { describe, expect, it, vi } from 'vitest';

import { EntityNotFoundError } from '@/server/libs/errors/domain-errors';
import { createDeletePost } from './deletePost';

describe('deletePost', () => {
  it('throws EntityNotFoundError when post is not found', async () => {
    const removeMedia = vi.fn();
    const deletePost = createDeletePost({
      deletePostRecord: vi.fn().mockResolvedValue({ deleted: false, removedR2Keys: [] }),
      removeMedia,
    });

    await expect(deletePost('missing')).rejects.toThrow(EntityNotFoundError);
    expect(removeMedia).not.toHaveBeenCalled();
  });

  it('deletes associated R2 media objects after deleting the post', async () => {
    const removeMedia = vi.fn().mockResolvedValue(undefined);
    const deletePost = createDeletePost({
      deletePostRecord: vi.fn().mockResolvedValue({
        deleted: true,
        slug: 'my-post',
        removedR2Keys: ['2026/12/a.webp', '2026/12/b.webp'],
      }),
      removeMedia,
    });

    const result = await deletePost('p1');
    expect(result).toEqual({ id: 'p1', slug: 'my-post' });
    expect(removeMedia).toHaveBeenCalledTimes(2);
    expect(removeMedia).toHaveBeenCalledWith('2026/12/a.webp');
    expect(removeMedia).toHaveBeenCalledWith('2026/12/b.webp');
  });
});
