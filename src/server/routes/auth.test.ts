import { describe, expect, it } from 'vitest';

import { createApp } from '@/server/app';
import type { AppBindings } from '@/server/types/env';
import { AuthMeResponseSchema } from '@/shared/auth';

function createBindings(overrides: Partial<AppBindings> = {}): AppBindings {
  return {
    APP_ENV: 'production',
    ALLOWED_GITHUB_LOGIN: 'duckycoding-dev',
    SITE_URL: 'https://davidemilan.com',
    GITHUB_CLIENT_ID: 'test-client-id',
    GITHUB_CLIENT_SECRET: 'test-client-secret',
    ASSETS: {} as Fetcher,
    DB: {} as D1Database,
    MEDIA: {} as R2Bucket,
    ...overrides,
  };
}

describe('auth routes', () => {
  it('returns unauthenticated status on /api/auth/me without a cookie', async () => {
    const app = createApp();
    const response = await app.request('/api/auth/me', undefined, createBindings());

    expect(response.status).toBe(200);
    const body = AuthMeResponseSchema.parse(await response.json());
    expect(body).toEqual({
      authenticated: false,
      devLoginEnabled: false,
    });
  });

  it('redirects to GitHub OAuth authorize URL and sets HttpOnly CSRF state cookie', async () => {
    const app = createApp();
    const response = await app.request('/api/auth/github', undefined, createBindings());

    expect(response.status).toBe(302);
    const location = response.headers.get('location');
    expect(location).toBeTruthy();

    const redirectUrl = new URL(location ?? '');
    expect(redirectUrl.origin).toBe('https://github.com');
    expect(redirectUrl.pathname).toBe('/login/oauth/authorize');
    expect(redirectUrl.searchParams.get('client_id')).toBe('test-client-id');
    expect(redirectUrl.searchParams.get('redirect_uri')).toBe('https://davidemilan.com/api/auth/github/callback');
    expect(redirectUrl.searchParams.get('state')).toBeTruthy();

    const setCookie = response.headers.get('set-cookie');
    expect(setCookie).toContain('dm_oauth_state=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Secure');
  });

  it('rejects /api/auth/dev-login in production', async () => {
    const app = createApp();
    const response = await app.request('/api/auth/dev-login', { method: 'POST' }, createBindings({ APP_ENV: 'production' }));

    expect(response.status).toBe(403);
  });

  it('clears the session cookie on /api/auth/logout', async () => {
    const app = createApp();
    const response = await app.request('/api/auth/logout', { method: 'POST' }, createBindings());

    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toContain('dm_session=;');
  });
});
