import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [
    cloudflare(),
    react({
      include: /src\/admin\/.*\.[tj]sx?$/,
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
    },
  },
  environments: {
    client: {
      build: {
        rollupOptions: {
          input: {
            admin: path.resolve(rootDir, 'admin/index.html'),
          },
        },
      },
    },
  },
});
