import { defineConfig } from 'oxfmt';

export default defineConfig({
  ignorePatterns: [
    '.cloudflare/**',
    '.wrangler/**',
    'dist/**',
    'coverage/**',
    'drizzle/**',
    'pnpm-lock.yaml',
  ],
  printWidth: 100,
  arrowParens: 'always',
  bracketSameLine: false,
  bracketSpacing: true,
  embeddedLanguageFormatting: 'auto',
  endOfLine: 'lf',
  insertFinalNewline: true,
  jsxSingleQuote: false,
  objectWrap: 'preserve',
  proseWrap: 'preserve',
  quoteProps: 'as-needed',
  semi: true,
  singleAttributePerLine: false,
  singleQuote: true,
  sortPackageJson: true,
  tabWidth: 2,
  trailingComma: 'all',
  useTabs: false,

  overrides: [
    {
      files: ['*.test.ts', '*.test.tsx', '*.test.mjs'],
      options: {
        printWidth: 140,
      },
    },
  ],
});
