import { Hono } from 'hono';

import { adminApiRoutes } from '@/server/routes/admin-api';
import { authRoutes } from '@/server/routes/auth';
import type { AppEnv } from '@/server/types/env';
import type { HealthResponse } from '@/shared/health';

export const apiRoutes = new Hono<AppEnv>()
  .get('/health', (c) => {
    const payload: HealthResponse = {
      status: 'ok',
      service: 'davidemilan.com',
    };

    return c.json(payload);
  })
  .route('/auth', authRoutes)
  .route('/admin', adminApiRoutes);

export type ApiRoutes = typeof apiRoutes;
