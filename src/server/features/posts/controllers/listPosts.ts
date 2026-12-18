import type { ListPostsResponse } from '@/shared/posts';
import type { ListPostsRecords } from '../repositories/listPosts';

export interface ListPostsDeps {
  listPostsRecords: ListPostsRecords;
}

export interface ListPostsInput {
  includeDrafts?: boolean;
  tagSlug?: string;
  page?: number;
  pageSize?: number;
}

export type ListPosts = (input?: ListPostsInput) => Promise<ListPostsResponse>;

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

export function createListPosts(deps: ListPostsDeps): ListPosts {
  return async function listPosts(input = {}) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const pageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Math.floor(input.pageSize ?? DEFAULT_PAGE_SIZE)),
    );

    const result = await deps.listPostsRecords({
      includeDrafts: input.includeDrafts,
      tagSlug: input.tagSlug,
      page,
      pageSize,
    });

    return {
      posts: result.posts,
      page,
      pageSize,
      hasMore: result.hasMore,
    };
  };
}
