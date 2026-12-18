import { describe, expect, it } from 'vitest';

import { createApp } from './app';
import { HealthResponseSchema } from '@/shared/health';

describe('createApp', () => {
  it('renders the public home page as semantic HTML without client JS', async () => {
    const app = createApp();
    const response = await app.request('/');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');

    const html = await response.text();
    expect(html).toContain('<h1>davidemilan.com</h1>');
    expect(html).not.toContain('<script');
  });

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

  it('returns 404 for unknown routes', async () => {
    const app = createApp();
    const response = await app.request('/does-not-exist');

    expect(response.status).toBe(404);
  });
});
