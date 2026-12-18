# davidemilan.com

Personal anti-social feed of short notes, thoughts, links, and photos at `davidemilan.com`.

## Stack

- **Runtime & Hosting:** Cloudflare Workers + D1 + R2 (`cf` CLI + `@cloudflare/vite-plugin` v2)
- **Public site (`/*`):** Hono JSX SSR — zero client JS by default
- **Admin (`/admin`):** Isolated mobile-first React SPA built with Vite 8, consuming typed Hono RPC APIs (`/api/*`)
- **Tooling:** TypeScript 7 (`tsgo`), Oxlint (`typeAware` + `typeCheck`), Oxfmt, Vitest, Commitlint, Husky

## Scripts

```bash
pnpm dev                        # Local dev server (workerd + Vite HMR for /admin)
pnpm build                      # Build Worker bundle + /admin SPA static assets
pnpm lint                       # Oxlint + type-aware linting + tsgo typecheck
pnpm format                     # Format with oxfmt
pnpm format:check               # Check formatting
pnpm test                       # Run Vitest unit & route tests
pnpm test:architecture-imports  # Verify architectural import boundary rules
pnpm deploy                     # Deploy via Cloudflare CLI (cf deploy)
```

See [AGENTS.md](./AGENTS.md) and [docs/codebase-architecture.md](./docs/codebase-architecture.md) for architectural rules and conventions.
