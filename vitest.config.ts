import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
    },
  },
  oxc: {
    jsx: {
      runtime: 'automatic',
      importSource: 'hono/jsx',
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
