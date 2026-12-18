import { Hono } from 'hono';

import type { AppEnv } from '@/server/types/env';
import type { HealthResponse } from '@/shared/health';

export const apiRoutes = new Hono<AppEnv>().get('/health', (c) => {
  const payload: HealthResponse = {
    status: 'ok',
    service: 'davidemilan.com',
  };

  return c.json(payload);
});

export type ApiRoutes = typeof apiRoutes;
