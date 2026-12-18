import { bindings, defineConfig, defineWorker } from 'cf/config';

export default defineConfig(({ mode }) => ({
  worker: defineWorker({
    name: 'davidemilan-com',
    entrypoint: './src/server/index.ts',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      notFoundHandling: 'none',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      APP_ENV: bindings.text(mode === 'development' ? 'development' : 'production'),
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: 'davidemilan-db' }),
      MEDIA: bindings.r2({ name: 'davidemilan-media' }),
    },
  }),
}));
