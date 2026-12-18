import { Hono } from 'hono';

import { Layout } from '@/server/components/Layout/Layout';
import type { AppEnv } from '@/server/types/env';

export const publicRoutes = new Hono<AppEnv>().get('/', (c) => {
  return c.html(
    <Layout
      title="Davide Milan"
      description="Feed personale di note, pensieri, link e foto su davidemilan.com."
    >
      <h1>davidemilan.com</h1>
      <p>Feed personale in costruzione.</p>
    </Layout>,
  );
});
