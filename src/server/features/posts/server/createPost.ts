import { createDatabaseClient } from '@/server/libs/database/client';
import type { Post } from '@/shared/posts';
import { createCreatePost } from '../controllers/createPost';
import { createFindPostBySlug } from '../repositories/findPostBySlug';
import { createInsertPost } from '../repositories/insertPost';

export async function createPost(d1: D1Database, rawInput: unknown): Promise<Post> {
  const db = createDatabaseClient(d1);
  const execute = createCreatePost({
    insertPost: createInsertPost(db),
    findPostBySlug: createFindPostBySlug(db),
  });
  return execute(rawInput);
}
