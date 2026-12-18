import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { describe, expect, it, vi } from 'vitest';

import { EntityNotFoundError, RepositoryValidationError, ValidationError } from './domain-errors';
import { createErrorHandler } from './http-error-handler';
import type { AppBindings, AppEnv } from '@/server/types/env';
import { ApiErrorResponseSchema } from '@/shared/errors';

function createTestEnv(appEnv: 'development' | 'production'): AppBindings {
  return {
    APP_ENV: appEnv,
    ALLOWED_GITHUB_LOGIN: 'duckycoding-dev',
    SITE_URL: 'https://davidemilan.com',
    ASSETS: {} as Fetcher,
    DB: {} as D1Database,
    MEDIA: {} as R2Bucket,
  };
}

describe('createErrorHandler', () => {
  it('hides internal DomainError messages in production unless showToClient is true', async () => {
    const logError = vi.fn();
    const app = new Hono<AppEnv>();
    app.onError(createErrorHandler({ logError }));
    app.get('/not-found', () => {
      throw new EntityNotFoundError('Post', 'secret-slug-123');
    });

    const response = await app.request('/not-found', undefined, createTestEnv('production'));

    expect(response.status).toBe(404);
    const body = ApiErrorResponseSchema.parse(await response.json());
    expect(body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Resource not found',
      },
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it('exposes DomainError messages and details in development mode', async () => {
    const app = new Hono<AppEnv>();
    app.onError(createErrorHandler({ logError: vi.fn() }));
    app.get('/not-found', () => {
      throw new EntityNotFoundError('Post', 'secret-slug-123', {
        details: { slug: 'secret-slug-123' },
      });
    });

    const response = await app.request('/not-found', undefined, createTestEnv('development'));

    expect(response.status).toBe(404);
    const body = ApiErrorResponseSchema.parse(await response.json());
    expect(body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Post "secret-slug-123" was not found',
        details: { slug: 'secret-slug-123' },
      },
    });
  });

  it('exposes ValidationError messages in production because showToClient defaults to true', async () => {
    const app = new Hono<AppEnv>();
    app.onError(createErrorHandler({ logError: vi.fn() }));
    app.get('/validate', () => {
      throw new ValidationError('Body markdown cannot be empty', {
        details: [{ path: ['bodyMd'], message: 'Required' }],
      });
    });

    const response = await app.request('/validate', undefined, createTestEnv('production'));

    expect(response.status).toBe(400);
    const body = ApiErrorResponseSchema.parse(await response.json());
    expect(body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Body markdown cannot be empty',
        details: [{ path: ['bodyMd'], message: 'Required' }],
      },
    });
  });

  it('logs 500 RepositoryValidationError and never exposes internal details in production', async () => {
    const logError = vi.fn();
    const app = new Hono<AppEnv>();
    app.onError(createErrorHandler({ logError }));
    app.get('/repo-fail', () => {
      throw new RepositoryValidationError('Post', {
        details: { rawRow: 'sensitive' },
      });
    });

    const response = await app.request('/repo-fail', undefined, createTestEnv('production'));

    expect(response.status).toBe(500);
    const body = ApiErrorResponseSchema.parse(await response.json());
    expect(body).toEqual({
      error: {
        code: 'REPOSITORY_VALIDATION_ERROR',
        message: 'Internal Server Error',
      },
    });
    expect(logError).toHaveBeenCalledTimes(1);
  });

  it('translates Hono HTTPException into the standard API error envelope', async () => {
    const app = new Hono<AppEnv>();
    app.onError(createErrorHandler({ logError: vi.fn() }));
    app.get('/http-exc', () => {
      throw new HTTPException(429, { message: 'Too many requests' });
    });

    const response = await app.request('/http-exc', undefined, createTestEnv('production'));

    expect(response.status).toBe(429);
    const body = ApiErrorResponseSchema.parse(await response.json());
    expect(body).toEqual({
      error: {
        code: 'HTTP_ERROR',
        message: 'Too many requests',
      },
    });
  });

  it('logs and masks unexpected errors in production', async () => {
    const logError = vi.fn();
    const app = new Hono<AppEnv>();
    app.onError(createErrorHandler({ logError }));
    app.get('/boom', () => {
      throw new Error('SQLITE_CONSTRAINT: internal table detail');
    });

    const response = await app.request('/boom', undefined, createTestEnv('production'));

    expect(response.status).toBe(500);
    const body = ApiErrorResponseSchema.parse(await response.json());
    expect(body).toEqual({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal Server Error',
      },
    });
    expect(logError).toHaveBeenCalledTimes(1);
  });
});
