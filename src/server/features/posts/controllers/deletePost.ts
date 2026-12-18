import { EntityNotFoundError } from '@/server/libs/errors/domain-errors';
import type { DeletePostRecord } from '../repositories/deletePost';

export interface DeletePostDeps {
  deletePostRecord: DeletePostRecord;
  removeMedia: (r2Key: string) => Promise<void>;
}

export interface DeletePostOutput {
  id: string;
  slug: string;
}

export type DeletePost = (id: string) => Promise<DeletePostOutput>;

export function createDeletePost(deps: DeletePostDeps): DeletePost {
  return async function deletePost(id) {
    const result = await deps.deletePostRecord(id);
    if (!result.deleted || !result.slug) {
      throw new EntityNotFoundError('Post', id);
    }

    if (result.removedR2Keys.length > 0) {
      await Promise.allSettled(result.removedR2Keys.map((key) => deps.removeMedia(key)));
    }

    return {
      id,
      slug: result.slug,
    };
  };
}
