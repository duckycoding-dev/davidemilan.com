---
created: 2026-12-17
updated: 2026-12-17
summary: Single source of truth for davidemilan.com repository layout, client/server isolation, per-operation feature layers, dependency rules, error model, and testing strategy.
---

# Codebase Architecture

This document defines where every file belongs, which imports are legal, and how features are built and tested in `davidemilan.com`. Every architectural boundary documented here is enforced automatically by `oxlint.config.ts` and verified by `scripts/architecture-imports.test.mjs`.

## Runtime zones (hard client ↔ server wall)

The repository is divided into four top-level source zones with distinct TypeScript project references and lint environments:

```text
src/
├── server/   # Cloudflare Worker (Hono JSX SSR + Hono RPC API) — NO browser globals
├── admin/    # Isolated /admin React SPA (Vite) — browser globals ONLY
├── client/   # Optional tiny progressive-enhancement scripts for public pages — browser globals ONLY
└── shared/   # Pure cross-runtime contracts (Zod schemas, DTOs, constants) — NO DOM, NO Workers APIs
```

```mermaid
flowchart LR
    Admin["src/admin (Browser SPA)"] -->|runtime + types| Shared["src/shared (Pure Zod & types)"]
    Client["src/client (Public micro-scripts)"] -->|runtime + types| Shared
    Server["src/server (Cloudflare Worker)"] -->|runtime + types| Shared
    Admin -. "import type ONLY (ApiRoutes)" .-> ApiRoute["src/server/routes/api.ts"]
```

### Zone boundary rules

1. **`src/shared/**`** may only import other `src/shared/**` modules and pure external packages (e.g. `zod`). It must never import from `src/server`, `src/admin`, `src/client`, `node:*`, or `cloudflare:*`.
2. **`src/server/**`** runs in Cloudflare Workers (`env: { browser: false }`). It must never import from `src/admin/**` or `src/client/**`, and must never reference browser DOM globals (`window`, `document`, `localStorage`).
3. **`src/admin/**`** and **`src/client/**`** run in the browser (`env: { browser: true }`). They must never import runtime code from `src/server/**`, `node:*`, or `cloudflare:*`.
   - **Single explicit exception:** `src/admin/api/client.ts` may use `import type { ApiRoutes } from '@/server/routes/api'` to type the Hono RPC client (`hc<ApiRoutes>`). Because `verbatimModuleSyntax` and `erasableSyntaxOnly` are enabled, this type-only import is completely erased from the browser bundle.

## Server directory structure

Inside `src/server/`, the codebase follows a **feature-first, operation-scoped** architecture inspired by `duckycoding-dev/secret-santa`:

```text
src/server/
├── index.ts                      # Worker entrypoint exporting the Hono app
├── app.ts                        # Hono app factory (routes, middleware, global onError)
├── routes/                       # Thin HTTP transport layer (request parsing, status codes, HTML/JSON responses)
│   ├── api.ts                    # Composed /api/* Hono router (exports ApiRoutes type)
│   └── public.tsx                # Public SSR pages (0 KB client JS)
├── features/
│   └── <feature>/
│       ├── server/               # Composition roots & ONLY public cross-feature API (1 file per operation)
│       ├── controllers/          # Business/application logic (factory DI, 1 file per operation)
│       ├── repositories/         # Persistence boundary (Drizzle/D1 queries, 1 file per operation)
│       ├── services/             # External-system boundary (R2, GitHub OAuth, OG fetch — add ONLY when needed)
│       ├── components/           # Feature-owned server-rendered Hono JSX components
│       ├── types/                # Feature-local types
│       └── utils/                # Feature-local pure helpers
├── components/                   # Shared server-rendered Hono JSX primitives (Layout, etc.)
├── libs/                         # Application-agnostic technical wrappers (DB client, R2 client, HTTP/error helpers)
├── types/                        # Server-wide types (AppEnv, DomainError)
└── utils/                        # Pure server-wide helpers with colocated unit tests
```

## Definition modules and dependency injection

Controllers, repositories, and services are **definition modules**: they export factory functions and narrow function-level contracts rather than constructing production dependency graphs. `server/<operation>.ts` files are **composition roots** that wire production dependencies lazily per operation.

```ts
// Feature repository definition module
export type FindPostBySlug = (slug: string) => Promise<Post | undefined>;

export function createFindPostBySlug(db: DatabaseClient): FindPostBySlug {
  return async function findPostBySlug(slug) {
    // Drizzle query + Zod validation on exit
  };
}
```

Do not require a broad multi-method repository interface when a controller needs one operation. Prefer narrow function-level contracts so every operation stays small, focused, and testable with inline fakes.

## Layer responsibilities and dependency direction

```mermaid
flowchart TD
    Route["src/server/routes/*"] --> PublicAPI["feature/server/<operation>"]
    PublicAPI --> Controller["feature/controllers/<operation>"]
    PublicAPI --> Repository["feature/repositories/<operation>"]
    PublicAPI --> Service["feature/services/<operation>"]
    PublicAPI --> DBLib["src/server/libs/database"]
    PublicAPI --> ExtLib["src/server/libs/<provider>"]
    Controller -. "injected" .-> Repository
    Controller -. "injected" .-> Service
    Repository -. "injected" .-> DBLib
    Service -. "injected" .-> ExtLib
```

### Routes (`src/server/routes/`)

Thin HTTP adapters only: parse/validate request inputs, invoke a `features/<feature>/server/<operation>` composition root, and render HTML (`hono/jsx`) or JSON. No business rules or SQL queries.

### Composition roots (`features/<feature>/server/<operation>.ts`)

Wire production libs, repositories, services, and controllers for a single operation. This is the **only** entry point other features or routes may import from a feature.

### Controllers (`features/<feature>/controllers/<operation>.ts`)

Own business and application logic. Depend on narrow injected repository/service function contracts, never on Hono `Context`, Drizzle, or external SDKs.

### Repositories (`features/<feature>/repositories/<operation>.ts`)

Own D1 persistence queries, persistence mapping, and exit validation. Must not contain unrelated business rules, call controllers, or coordinate other repositories.

### Services (`features/<feature>/services/<operation>.ts`)

Own non-persistence external integrations (Cloudflare R2, GitHub OAuth API, outbound HTTP fetches). Create `services/` **only** inside features that talk to an external system — never as empty placeholder folders.

### Libs (`src/server/libs/`)

Reusable technical abstractions (database client creation, storage client, session crypto, global error handler). Application-agnostic: libs must never depend on routes, components, or features.

### Utils (`src/server/utils/`, `src/admin/utils/`, `features/*/utils/`)

Small, pure, deterministic helpers with colocated unit tests. Must not depend on libs, services, repositories, controllers, routes, or features.

## Scope and ownership rules

Always place code with its narrowest meaningful owner:

```text
src/server/components/Layout/               # shared by unrelated server routes/features
src/server/features/posts/components/Card/  # owned by posts feature
src/admin/components/Button/                # shared across unrelated admin screens
src/admin/features/composer/components/     # owned by admin composer
```

- Cross-feature imports must target `@/server/features/<feature>/server/<operation>`.
- Never import another feature's `controllers/`, `repositories/`, `services/`, `libs/`, `types/`, or `utils/`.
- Start operation modules flat (`controllers/createPost.ts` + `controllers/createPost.test.ts`). Promote to a folder (`controllers/createPost/`) only when multiple implementation files are genuinely needed.

## Error handling model

API routes use **Pattern α (throw + bubble + compile-time-checked registry)**:

- Repositories and controllers throw typed `DomainError` instances carrying a discriminated `DomainErrorCode` union and a `showToClient` boolean (default `false`).
- A single global Hono `app.onError` handler maps every `DomainErrorCode` via a `Record<DomainErrorCode, HttpErrorSpec>` table so TypeScript fails compilation if a new domain error code lacks an HTTP mapping.
- Public SSR routes map missing resources directly to semantic `404` HTML responses.

## Testing

- Colocate unit tests with the module they test (`foo.ts` → `foo.test.ts`). Use `*.integration.test.ts` for integration tests.
- Unit tests consume definition modules (factories) with lightweight inline fakes replacing only the layer immediately below the subject.
- Route tests use Hono's `app.request(...)` directly without needing a running HTTP server.
- Architectural boundary tests live in `scripts/architecture-imports.test.mjs` and run via `pnpm test:architecture-imports`.

## Agent checklist

Before creating or editing code, verify:

1. Code is placed in the right runtime zone (`server`, `admin`, `client`, `shared`) with the narrowest meaningful owner.
2. No `src/admin/**` or `src/client/**` file imports runtime code from `src/server/**`.
3. No `src/server/**` file uses browser globals or imports from `src/admin/**` or `src/client/**`.
4. `src/server/routes/` stays HTTP-thin and delegates to `features/<feature>/server/<operation>`.
5. Cross-feature imports only target `features/<feature>/server/<operation>`.
6. Definition modules (`controllers`, `repositories`, `services`) accept dependencies via factories and narrow function contracts.
7. `services/` is created only when a feature integrates with an external system.
8. Utils remain pure and independent of higher layers.
9. Tests are colocated and `pnpm lint`, `pnpm format:check`, and `pnpm test` pass.
