import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';

import { AuthenticationError } from '@/server/libs/errors/domain-errors';
import type { AppEnv } from '@/server/types/env';
import { SESSION_COOKIE_NAME } from '../types/auth';
import { verifySession } from './verifySession';

export const requireAdminSession = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (!token) {
    throw new AuthenticationError('Admin authentication required', { showToClient: true });
  }

  const session = await verifySession(c.env.DB, token);
  if (!session) {
    throw new AuthenticationError('Admin authentication required', { showToClient: true });
  }

  c.set('session', session);
  await next();
});

export {
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_TTL_SECONDS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from '../types/auth';
