import { Hono } from 'hono';

import { requireAdminSession } from '@/server/features/auth/server/requireAdminSession';
import { removeMedia } from '@/server/features/media/server/removeMedia';
import { uploadMedia } from '@/server/features/media/server/uploadMedia';
import { createPost } from '@/server/features/posts/server/createPost';
import { deletePost } from '@/server/features/posts/server/deletePost';
import { getPostById } from '@/server/features/posts/server/getPostById';
import { listPosts } from '@/server/features/posts/server/listPosts';
import { updatePost } from '@/server/features/posts/server/updatePost';
import { purgePublicPaths } from '@/server/libs/cache/edge-cache';
import { EntityNotFoundError, ValidationError } from '@/server/libs/errors/domain-errors';
import type { AppEnv } from '@/server/types/env';

function parsePositiveIntQuery(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const adminApiRoutes = new Hono<AppEnv>()
  .use('*', requireAdminSession)
  .get('/posts', async (c) => {
    const page = parsePositiveIntQuery(c.req.query('page'), 1);
    const pageSize = parsePositiveIntQuery(c.req.query('pageSize'), 25);
    const result = await listPosts(c.env.DB, {
      includeDrafts: true,
      page,
      pageSize,
    });
    return c.json(result);
  })
  .get('/posts/:id', async (c) => {
    const id = c.req.param('id');
    const post = await getPostById(c.env.DB, id);
    if (!post) {
      throw new EntityNotFoundError('Post', id);
    }
    return c.json({ post });
  })
  .post('/posts', async (c) => {
    const body: unknown = await c.req.json();
    const post = await createPost(c.env.DB, body);

    const pathsToPurge = ['/', '/rss.xml', '/sitemap.xml', `/p/${post.slug}`];
    for (const tag of post.tags) {
      pathsToPurge.push(`/tag/${tag.slug}`);
    }
    await purgePublicPaths(c.env.SITE_URL, pathsToPurge);

    return c.json({ post }, 201);
  })
  .patch('/posts/:id', async (c) => {
    const id = c.req.param('id');
    const body: unknown = await c.req.json();
    const post = await updatePost(c.env.DB, c.env.MEDIA, id, body);

    const pathsToPurge = ['/', '/rss.xml', '/sitemap.xml', `/p/${post.slug}`];
    for (const tag of post.tags) {
      pathsToPurge.push(`/tag/${tag.slug}`);
    }
    await purgePublicPaths(c.env.SITE_URL, pathsToPurge);

    return c.json({ post });
  })
  .delete('/posts/:id', async (c) => {
    const id = c.req.param('id');
    const deleted = await deletePost(c.env.DB, c.env.MEDIA, id);

    await purgePublicPaths(c.env.SITE_URL, ['/', '/rss.xml', '/sitemap.xml', `/p/${deleted.slug}`]);

    return c.json({ ok: true as const, id: deleted.id });
  })
  .post('/media', async (c) => {
    const formData = await c.req.formData();
    const file = formData.get('file');
    const widthRaw = formData.get('width');
    const heightRaw = formData.get('height');

    if (!(file instanceof File)) {
      throw new ValidationError('Missing image "file" field in multipart form data');
    }

    const width = typeof widthRaw === 'string' ? Number.parseInt(widthRaw, 10) : Number.NaN;
    const height = typeof heightRaw === 'string' ? Number.parseInt(heightRaw, 10) : Number.NaN;

    const bytes = await file.arrayBuffer();
    const uploaded = await uploadMedia(c.env.MEDIA, {
      bytes,
      mimeType: file.type,
      width,
      height,
    });

    return c.json(uploaded, 201);
  })
  .delete('/media', async (c) => {
    const r2Key = c.req.query('key');
    if (!r2Key) {
      throw new ValidationError('Missing "key" query parameter');
    }
    await removeMedia(c.env.MEDIA, r2Key);
    return c.json({ ok: true as const });
  });
