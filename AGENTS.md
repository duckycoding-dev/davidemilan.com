# AGENTS.md — davidemilan.com

Personal anti-social feed at `davidemilan.com`: zero-JS server-rendered public site (`hono/jsx` on Cloudflare Workers) paired with an isolated mobile-first React SPA at `/admin` consuming typed Hono RPC APIs, backed by Cloudflare D1 and R2.

## Validation commands

Run all validation commands from the repository root.

### Linting and type checking

- Run `pnpm lint` after each coherent batch of code changes so problems are reported while the relevant context is still fresh.
- Run `pnpm lint` again before completing any task that changes code.
- Treat `pnpm lint` as the routine combined lint-and-type-check command. Oxlint is configured with `typeAware` and `typeCheck` via `oxlint-tsgolint` (TypeScript 7 / `tsgo`).
- Do not run `tsc` as an additional routine validation step; run it only when diagnosing TypeScript project references or linter configuration itself.
- If `oxlint.config.ts` or architectural import boundaries change, run `pnpm test:architecture-imports`.
- Linting and type checking do not replace unit tests (`pnpm test`), builds (`pnpm build`), or runtime verification.

### Formatting

- Run `pnpm format` after changing code or documentation to apply `oxfmt`.
- Run `pnpm format:check` when verifying formatting without modifying files.
- Review formatting changes and do not retain unrelated modifications.

### Tests and build

- `pnpm test` — Vitest unit and route tests (colocated `*.test.ts(x)` under `src/`).
- `pnpm test:architecture-imports` — fixture-based test suite verifying every import boundary rule in `oxlint.config.ts`.
- `pnpm build` — Vite 8 build for both the Cloudflare Worker SSR bundle and the `/admin` SPA static assets (writes to `.cloudflare/output/`).

## Git commits

- Do **not** add `Co-Authored-By:` or any AI co-author trailer to commits.
- Follow Conventional Commits (`type(scope): subject`, lowercase, no trailing period), enforced by `commitlint.config.ts`.
- Allowed types: `feat`, `fix`, `content`, `chore`, `docs`, `style`, `refactor`, `revert`.

## Database migrations (Cloudflare D1 + Drizzle)

- Schema lives in `src/server/libs/database/schema.ts` and SQL migrations are versioned in `drizzle/` (starting from `drizzle/0000_init_schema.sql`).
- Generate a named migration after editing the schema with: `pnpm db:generate --name <short_snake_case_description>`.
- Always inspect generated `.sql` files in `drizzle/` before running or committing them.
- Commit both `src/server/libs/database/schema.ts` and the generated files in `drizzle/` (including `drizzle/meta/`).
- **Never** run `db:push` against production or any database with real data.

## Conventions

- **TypeScript strictness:** `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `verbatimModuleSyntax` (`import type` required for type-only imports), no `any`, avoid `!` non-null assertions.
- **Public vs Admin separation:**
  - Public routes (`src/server/routes/public*`, `src/server/components/**`, `src/server/features/*/components/**`) render pure semantic HTML via `hono/jsx` with **0 KB client JS** by default. Prefer native HTML/CSS platform APIs (`<dialog>`, `<details>`, Invoker Commands, `@view-transition`, CSS scroll-driven animations).
  - Admin SPA (`src/admin/**`) runs React in the browser, is marked `noindex, nofollow`, and talks to `/api/*` exclusively via the typed Hono RPC client (`src/admin/api/client.ts`).
- **Styling approach:** During functional phases, keep HTML semantic and unstyled (minimal readability styles only if strictly needed). Design system, layout, and visual polish live in a dedicated UI/UX phase.
- **Charts and graphs:** Always use Mermaid syntax in docs when possible; avoid ASCII drawings except for filesystem trees.

## Issue tracking

Track discovered bugs, dependency blocks, and tech debt in `docs/issues/discovered.md` (`BUG-XXX`, `DEP-XXX`, `CLEANUP-XXX`). Remove entries once resolved.

## Project structure architecture

@docs/codebase-architecture.md is the single source of truth for:

- where every file belongs (`src/server`, `src/admin`, `src/client`, `src/shared`)
- the client ↔ server boundary wall and allowed cross-runtime imports
- the per-operation feature layer model (`server`, `controllers`, `repositories`, `services`)
- how tests and error handling are structured
