import { describe, expect, it } from 'vitest';

import { createApp } from './app';
import { HealthResponseSchema } from '@/shared/health';

describe('createApp', () => {
  it('returns a valid health payload on /api/health', async () => {
    const app = createApp();
    const response = await app.request('/api/health');

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(HealthResponseSchema.parse(body)).toEqual({
      status: 'ok',
      service: 'davidemilan.com',
    });
  });

  it('rejects unauthenticated requests to /api/admin/posts with 401', async () => {
    const app = createApp();
    const response = await app.request('/api/admin/posts');

    expect(response.status).toBe(401);
  });

  it('returns 404 for unknown routes', async () => {
    const app = createApp();
    const response = await app.request('/does-not-exist');

    expect(response.status).toBe(404);
  });
});
