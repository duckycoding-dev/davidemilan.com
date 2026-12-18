import { Hono } from 'hono';

import { createErrorHandler } from '@/server/libs/errors/http-error-handler';
import { apiRoutes } from '@/server/routes/api';
import { mediaRoutes } from '@/server/routes/media';
import { publicRoutes } from '@/server/routes/public';
import type { AppEnv } from '@/server/types/env';

export function createApp() {
  const app = new Hono<AppEnv>();

  app.onError(createErrorHandler());

  app.route('/api', apiRoutes);
  app.route('/media', mediaRoutes);

  app.get('/admin/*', (c) => {
    const adminEntryUrl = new URL('/admin/index.html', c.req.url);
    return c.env.ASSETS.fetch(new Request(adminEntryUrl, c.req.raw));
  });

  app.route('/', publicRoutes);

  app.notFound((c) => c.text('Not found', 404));

  return app;
}
