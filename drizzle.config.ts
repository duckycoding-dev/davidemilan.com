import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/server/libs/database/schema.ts',
  out: './drizzle',
  strict: true,
  verbose: true,
});
