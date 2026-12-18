import { createDatabaseClient } from '@/server/libs/database/client';
import type { Post } from '@/shared/posts';
import { createFindPostBySlug } from '../repositories/findPostBySlug';
import type { FindPostBySlugOptions } from '../repositories/findPostBySlug';

export async function getPostBySlug(
  d1: D1Database,
  slug: string,
  options?: FindPostBySlugOptions,
): Promise<Post | undefined> {
  const db = createDatabaseClient(d1);
  return createFindPostBySlug(db)(slug, options);
}
