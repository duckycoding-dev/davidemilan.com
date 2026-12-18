import { bindings, defineConfig, defineWorker } from 'cf/config';

export default defineConfig(({ mode }) => ({
  worker: defineWorker({
    name: 'davidemilan-com',
    entrypoint: './src/server/index.ts',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      notFoundHandling: 'none',
      runWorkerFirst: ['/api/*', '/media/*', '/rss.xml', '/sitemap.xml'],
    },
    env: {
      APP_ENV: bindings.text(mode === 'development' ? 'development' : 'production'),
      ALLOWED_GITHUB_LOGIN: bindings.text('duckycoding-dev'),
      SITE_URL: bindings.text(
        mode === 'development' ? 'http://localhost:5173' : 'https://davidemilan.com',
      ),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: 'davidemilan-db' }),
      MEDIA: bindings.r2({ name: 'davidemilan-media' }),
    },
  }),
}));
