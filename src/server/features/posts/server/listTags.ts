import { createDatabaseClient } from '@/server/libs/database/client';
import type { Tag } from '@/shared/posts';
import { createListPublishedTags } from '../repositories/listTags';

export async function listPublishedTags(d1: D1Database): Promise<Tag[]> {
  const db = createDatabaseClient(d1);
  return createListPublishedTags(db)();
}
