import { Hono } from 'hono';

import { serveMedia } from '@/server/features/media/server/serveMedia';
import type { AppEnv } from '@/server/types/env';

export const mediaRoutes = new Hono<AppEnv>().get('/*', async (c) => {
  const key = c.req.path.replace(/^\/media\//, '');
  const stored = await serveMedia(c.env.MEDIA, key);

  if (!stored) {
    return c.text('Not found', 404);
  }

  const ifNoneMatch = c.req.header('if-none-match');
  if (ifNoneMatch && ifNoneMatch === stored.etag) {
    return c.body(null, 304);
  }

  return new Response(stored.body, {
    status: 200,
    headers: {
      'content-type': stored.contentType,
      'content-length': String(stored.size),
      etag: stored.etag,
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });
});
