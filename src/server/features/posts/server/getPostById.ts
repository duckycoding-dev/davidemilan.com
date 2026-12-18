import { createDatabaseClient } from '@/server/libs/database/client';
import type { Post } from '@/shared/posts';
import { createFindPostById } from '../repositories/findPostById';

export async function getPostById(d1: D1Database, id: string): Promise<Post | undefined> {
  const db = createDatabaseClient(d1);
  return createFindPostById(db)(id);
}
