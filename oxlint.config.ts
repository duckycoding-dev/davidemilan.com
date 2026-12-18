import { defineConfig } from 'oxlint';

const nonCanonicalParentTraversalPattern = {
  regex: '(?:^|/)(?:\\.*[^./][^/]*|\\.{3,})/(?:\\./|/)*\\.\\.(?:/|$)',
  message:
    'Do not use parent traversal after a named path segment. Normalize the import path so architectural boundaries remain visible to linting.',
};

const sharedRestrictedImportPattern = {
  regex:
    '^(?:@/(?:server|admin|client)(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:src/)?(?:server|admin|client)(?:/|$)|(?:node|cloudflare):|react(?:/|$)|react-dom(?:/|$)|hono(?:/|$))',
  message:
    'src/shared must remain pure and runtime-agnostic. Do not import server, admin, client, framework, Node, or Cloudflare modules.',
};

const serverCrossZoneImportPattern = {
  regex:
    '^(?:@/(?:admin|client)(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:src/)?(?:admin|client)(?:/|$)|react(?:/|$)|react-dom(?:/|$))',
  message:
    'Server code runs on Cloudflare Workers and must never import browser SPA (src/admin), public client scripts (src/client), or React.',
};

const browserStrictServerImportPattern = {
  regex:
    '^(?:@/server(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:src/)?server(?:/|$)|(?:node|cloudflare):)',
  message:
    'Browser code (src/admin, src/client) must never import from src/server, node:*, or cloudflare:*. Use src/shared for shared contracts and src/admin/api/client.ts for RPC calls.',
};

const adminApiClientServerAliasPattern = {
  group: ['@/server', '@/server/*', '@/server/**', '!@/server/types/api'],
  message:
    'src/admin/api may only type-import @/server/types/api for Hono RPC typing. Never import any other server module.',
};

const adminApiClientRelativeOrRuntimePattern = {
  regex: '^(?:(?:(?:\\./)|(?:\\.\\./))+(?:src/)?server(?:/|$)|(?:node|cloudflare):)',
  message:
    'src/admin/api must never use relative imports into src/server or import node:* / cloudflare:* modules.',
};

const featurePrivateImportPattern = {
  regex:
    '^(?:@/server/|(?:(?:\\./)|(?:\\.\\./))+(?:src/server/)?)features/[^/]+/(?:controllers|libs|repositories|services|types|utils)(?:/|$)',
  message:
    'Feature internals are private. Import a server composition root from outside the owning feature; use relative imports only inside the owner.',
};

const utilRestrictedImportPattern = {
  regex:
    '^(?:@/server/(?:routes|components|features|libs)(?:/|$)|@/admin/(?:api|components|features)(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:routes|components|controllers|features|libs|repositories|server|services|api)(?:/|$))',
  message:
    'Utils are low-level pure helpers and may depend only on other low-level utils, shared schemas, and data types.',
};

const libRestrictedImportPattern = {
  regex:
    '^(?:@/server/(?:routes|components|features)(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:routes|components|controllers|features|repositories|server|services)(?:/|$))',
  message:
    'Libs are low-level technical boundaries and must not depend on routes, components, or feature application layers.',
};

const serviceRestrictedImportPattern = {
  regex:
    '^(?:@/server/(?:routes|components)(?:/|$)|@/server/features/[^/]+/(?:components|controllers|repositories|server|services)(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:routes|components|controllers|repositories|server|services)(?:/|$))',
  message:
    'Services are operation-level external-system boundaries. Move orchestration to a controller and persistence to a repository.',
};

const repositoryRestrictedImportPattern = {
  regex:
    '^(?:@/server/(?:routes|components)(?:/|$)|@/server/features/[^/]+/(?:components|controllers|repositories|server|services)(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:routes|components|controllers|repositories|server|services)(?:/|$))',
  message:
    'Repositories are operation-level persistence boundaries and must not depend on application orchestration or services.',
};

const controllerRestrictedImportPattern = {
  regex:
    '^(?:@/server/(?:routes|components)(?:/|$)|@/server/features/[^/]+/(?:components|controllers|server)(?:/|$)|(?:(?:\\./)|(?:\\.\\./))+(?:routes|components|controllers|server)(?:/|$))',
  message:
    'Controllers are definition modules. Inject dependencies instead of importing routes, composition roots, or other controllers.',
};

export default defineConfig({
  categories: {
    correctness: 'warn',
  },
  plugins: ['typescript', 'import'],
  options: {
    typeAware: true,
    typeCheck: true,
  },
  env: {
    builtin: true,
  },
  ignorePatterns: ['.cloudflare/**', '.wrangler/**', 'dist/**', 'coverage/**', 'scripts/**'],
  rules: {
    'no-array-constructor': 'error',
    'no-unused-expressions': 'warn',
    'no-unused-vars': 'warn',
    'no-var': 'error',
    'prefer-const': 'error',
    'prefer-rest-params': 'error',
    'prefer-spread': 'error',
    'typescript/ban-ts-comment': 'error',
    'typescript/consistent-type-imports': [
      'error',
      {
        prefer: 'type-imports',
        fixStyle: 'separate-type-imports',
      },
    ],
    'typescript/no-duplicate-enum-values': 'error',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-extra-non-null-assertion': 'error',
    'typescript/no-misused-new': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-non-null-asserted-optional-chain': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/no-this-alias': 'error',
    'typescript/no-unnecessary-type-constraint': 'error',
    'typescript/no-unsafe-declaration-merging': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'typescript/no-wrapper-object-types': 'error',
    'typescript/prefer-as-const': 'error',
    'typescript/prefer-namespace-keyword': 'error',
    'typescript/triple-slash-reference': 'error',
  },
  overrides: [
    // Runtime-agnostic shared contracts
    {
      files: ['src/shared/**/*.{ts,mts,cts}'],
      env: {
        browser: false,
        node: false,
      },
      rules: {
        'no-restricted-globals': [
          'error',
          'window',
          'document',
          'localStorage',
          'sessionStorage',
          'HTMLElement',
        ],
        'no-restricted-imports': [
          'error',
          {
            patterns: [nonCanonicalParentTraversalPattern, sharedRestrictedImportPattern],
          },
        ],
      },
    },
    // Server zone (Cloudflare Workers + Hono JSX SSR)
    {
      files: ['src/server/**/*.{ts,tsx,mts,cts}'],
      env: {
        browser: false,
      },
      rules: {
        'no-restricted-globals': [
          'error',
          {
            name: 'window',
            message: 'Browser DOM globals are forbidden in src/server.',
          },
          {
            name: 'document',
            message: 'Browser DOM globals are forbidden in src/server.',
          },
          {
            name: 'localStorage',
            message: 'Browser storage globals are forbidden in src/server.',
          },
          {
            name: 'sessionStorage',
            message: 'Browser storage globals are forbidden in src/server.',
          },
          {
            name: 'HTMLElement',
            message: 'Browser DOM globals are forbidden in src/server.',
          },
        ],
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              serverCrossZoneImportPattern,
              featurePrivateImportPattern,
            ],
          },
        ],
      },
    },
    // Admin SPA & public client scripts (browser-only)
    {
      files: ['src/admin/**/*.{ts,tsx,mts,cts}', 'src/client/**/*.{ts,tsx,mts,cts}'],
      env: {
        browser: true,
        node: false,
      },
      plugins: ['react', 'jsx-a11y'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [nonCanonicalParentTraversalPattern, browserStrictServerImportPattern],
          },
        ],
        'react/display-name': 'error',
        'react/jsx-key': 'error',
        'react/jsx-no-comment-textnodes': 'error',
        'react/jsx-no-duplicate-props': 'error',
        'react/jsx-no-undef': 'error',
        'react/no-children-prop': 'error',
        'react/no-danger-with-children': 'error',
        'react/no-direct-mutation-state': 'error',
        'react/no-render-return-value': 'error',
        'react/no-string-refs': 'error',
        'react/no-unescaped-entities': 'error',
        'react/react-in-jsx-scope': 'off',
        'react/rules-of-hooks': 'error',
        'react/exhaustive-deps': 'warn',
        'jsx-a11y/alt-text': 'warn',
        'jsx-a11y/aria-props': 'warn',
        'jsx-a11y/aria-proptypes': 'warn',
        'jsx-a11y/aria-unsupported-elements': 'warn',
        'jsx-a11y/role-has-required-aria-props': 'warn',
        'jsx-a11y/role-supports-aria-props': 'warn',
      },
    },
    // Narrow exception: src/admin/api/* may type-import ONLY @/server/types/api
    {
      files: ['src/admin/api/**/*.{ts,mts,cts}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              adminApiClientServerAliasPattern,
              adminApiClientRelativeOrRuntimePattern,
            ],
          },
        ],
      },
    },
    // Pure utils (server, admin, client, or feature-local)
    {
      files: ['src/server/**/utils/**/*.{ts,tsx,mts,cts}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              serverCrossZoneImportPattern,
              featurePrivateImportPattern,
              utilRestrictedImportPattern,
            ],
          },
        ],
      },
    },
    {
      files: [
        'src/admin/**/utils/**/*.{ts,tsx,mts,cts}',
        'src/client/**/utils/**/*.{ts,tsx,mts,cts}',
      ],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              browserStrictServerImportPattern,
              utilRestrictedImportPattern,
            ],
          },
        ],
      },
    },
    // Server libs
    {
      files: ['src/server/**/libs/**/*.{ts,tsx,mts,cts}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              serverCrossZoneImportPattern,
              featurePrivateImportPattern,
              libRestrictedImportPattern,
            ],
          },
        ],
      },
    },
    // Server feature services
    {
      files: ['src/server/features/*/services/**/*.{ts,tsx,mts,cts}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              serverCrossZoneImportPattern,
              featurePrivateImportPattern,
              serviceRestrictedImportPattern,
            ],
          },
        ],
      },
    },
    // Server feature repositories
    {
      files: ['src/server/features/*/repositories/**/*.{ts,tsx,mts,cts}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              serverCrossZoneImportPattern,
              featurePrivateImportPattern,
              repositoryRestrictedImportPattern,
            ],
          },
        ],
      },
    },
    // Server feature controllers
    {
      files: ['src/server/features/*/controllers/**/*.{ts,tsx,mts,cts}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              nonCanonicalParentTraversalPattern,
              serverCrossZoneImportPattern,
              featurePrivateImportPattern,
              controllerRestrictedImportPattern,
            ],
          },
        ],
      },
    },
  ],
});
