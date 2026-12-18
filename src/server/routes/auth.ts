import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import { completeGitHubLogin } from '@/server/features/auth/server/completeGitHubLogin';
import { createDevSession } from '@/server/features/auth/server/createDevSession';
import { logoutSession } from '@/server/features/auth/server/logoutSession';
import {
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_TTL_SECONDS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from '@/server/features/auth/server/requireAdminSession';
import { verifySession } from '@/server/features/auth/server/verifySession';
import { AuthenticationError, ExternalServiceError } from '@/server/libs/errors/domain-errors';
import type { AppEnv } from '@/server/types/env';
import { generateRandomToken } from '@/server/utils/crypto';
import type { AuthMeResponse } from '@/shared/auth';

function isSecureRequest(url: string, appEnv: 'development' | 'production'): boolean {
  return appEnv === 'production' || url.startsWith('https://');
}

export const authRoutes = new Hono<AppEnv>()
  .get('/me', async (c) => {
    const devLoginEnabled = c.env.APP_ENV === 'development';
    const token = getCookie(c, SESSION_COOKIE_NAME);
    const session = token ? await verifySession(c.env.DB, token) : undefined;

    if (!session) {
      const payload: AuthMeResponse = {
        authenticated: false,
        devLoginEnabled,
      };
      return c.json(payload);
    }

    const payload: AuthMeResponse = {
      authenticated: true,
      devLoginEnabled,
      user: {
        githubLogin: session.githubLogin,
        githubId: session.githubId,
        expiresAt: session.expiresAt.toISOString(),
      },
    };
    return c.json(payload);
  })
  .get('/github', (c) => {
    const clientId = c.env.GITHUB_CLIENT_ID;
    if (!clientId) {
      throw new ExternalServiceError('GitHub OAuth', {
        message: 'GITHUB_CLIENT_ID secret is not configured',
      });
    }

    const state = generateRandomToken(24);
    const secure = isSecureRequest(c.req.url, c.env.APP_ENV);
    setCookie(c, OAUTH_STATE_COOKIE_NAME, state, {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      path: '/api/auth',
      maxAge: OAUTH_STATE_TTL_SECONDS,
    });

    const redirectUri = new URL('/api/auth/github/callback', c.env.SITE_URL).toString();
    const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
    authorizeUrl.searchParams.set('client_id', clientId);
    authorizeUrl.searchParams.set('redirect_uri', redirectUri);
    authorizeUrl.searchParams.set('scope', 'read:user');
    authorizeUrl.searchParams.set('state', state);

    return c.redirect(authorizeUrl.toString(), 302);
  })
  .get('/github/callback', async (c) => {
    const code = c.req.query('code');
    const state = c.req.query('state');
    const expectedState = getCookie(c, OAUTH_STATE_COOKIE_NAME);

    deleteCookie(c, OAUTH_STATE_COOKIE_NAME, { path: '/api/auth' });

    if (!code || !state || !expectedState) {
      throw new AuthenticationError('Missing OAuth code or state', { showToClient: true });
    }

    const clientId = c.env.GITHUB_CLIENT_ID;
    const clientSecret = c.env.GITHUB_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new ExternalServiceError('GitHub OAuth', {
        message: 'GitHub OAuth secrets are not configured',
      });
    }

    const redirectUri = new URL('/api/auth/github/callback', c.env.SITE_URL).toString();
    const result = await completeGitHubLogin(c.env.DB, {
      code,
      state,
      expectedState,
      clientId,
      clientSecret,
      redirectUri,
      allowedGitHubLogin: c.env.ALLOWED_GITHUB_LOGIN,
    });

    const secure = isSecureRequest(c.req.url, c.env.APP_ENV);
    setCookie(c, SESSION_COOKIE_NAME, result.rawSessionToken, {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      path: '/',
      maxAge: SESSION_TTL_SECONDS,
    });

    return c.redirect('/admin/', 302);
  })
  .post('/dev-login', async (c) => {
    const result = await createDevSession(c.env.DB, c.env.APP_ENV, c.env.ALLOWED_GITHUB_LOGIN);

    const secure = isSecureRequest(c.req.url, c.env.APP_ENV);
    setCookie(c, SESSION_COOKIE_NAME, result.rawSessionToken, {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      path: '/',
      maxAge: SESSION_TTL_SECONDS,
    });

    const payload: AuthMeResponse = {
      authenticated: true,
      devLoginEnabled: true,
      user: {
        githubLogin: result.githubLogin,
        githubId: result.githubId,
        expiresAt: result.expiresAt.toISOString(),
      },
    };
    return c.json(payload);
  })
  .post('/logout', async (c) => {
    const token = getCookie(c, SESSION_COOKIE_NAME);
    if (token) {
      await logoutSession(c.env.DB, token);
    }

    deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
    return c.json({ ok: true as const });
  });
