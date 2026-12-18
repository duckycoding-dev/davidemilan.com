import { createDatabaseClient } from '@/server/libs/database/client';
import type { ListPostsResponse } from '@/shared/posts';
import { createListPosts } from '../controllers/listPosts';
import type { ListPostsInput } from '../controllers/listPosts';
import { createListPostsRecords } from '../repositories/listPosts';

export async function listPosts(
  d1: D1Database,
  input?: ListPostsInput,
): Promise<ListPostsResponse> {
  const db = createDatabaseClient(d1);
  const execute = createListPosts({
    listPostsRecords: createListPostsRecords(db),
  });
  return execute(input);
}
