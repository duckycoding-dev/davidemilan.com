import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, rm, rmdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oxlintPath = path.join(projectRoot, 'node_modules', '.bin', 'oxlint');
const fixtureName = `arch_lint_${process.pid}_${Date.now()}`;
const sourceRoot = path.join(projectRoot, 'src');

const parentDirectories = [
  path.join(sourceRoot, 'client'),
  path.join(sourceRoot, 'admin', 'utils'),
  path.join(sourceRoot, 'server', 'features'),
  path.join(sourceRoot, 'server', 'libs'),
  path.join(sourceRoot, 'server', 'utils'),
];
const parentsCreatedByTest = parentDirectories.filter((directory) => !existsSync(directory));

const fixtureDirectories = [
  path.join(sourceRoot, 'shared', fixtureName),
  path.join(sourceRoot, 'client', fixtureName),
  path.join(sourceRoot, 'admin', fixtureName),
  path.join(sourceRoot, 'admin', 'api', fixtureName),
  path.join(sourceRoot, 'admin', 'utils', fixtureName),
  path.join(sourceRoot, 'server', 'routes', fixtureName),
  path.join(sourceRoot, 'server', 'components', fixtureName),
  path.join(sourceRoot, 'server', 'libs', fixtureName),
  path.join(sourceRoot, 'server', 'utils', fixtureName),
  path.join(sourceRoot, 'server', 'features', fixtureName),
];

async function writeFixture(relativePath, source) {
  const absolutePath = path.join(sourceRoot, relativePath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, source);
  return absolutePath;
}

function lintAll(filePaths) {
  const result = spawnSync(oxlintPath, ['--format', 'json', ...filePaths], {
    cwd: projectRoot,
    encoding: 'utf8',
  });

  assert.equal(result.error, undefined);
  assert.ok(result.stdout.trim().length > 0, `Expected JSON output from oxlint, stderr:\n${result.stderr}`);

  const parsed = JSON.parse(result.stdout);
  const byFile = new Map();

  for (const diagnostic of parsed.diagnostics ?? []) {
    const normalized = path.resolve(projectRoot, diagnostic.filename);
    const list = byFile.get(normalized) ?? [];
    list.push(diagnostic);
    byFile.set(normalized, list);
  }

  return byFile;
}

function assertAllowed(description, filePath, diagnosticsByFile) {
  const diagnostics = diagnosticsByFile.get(path.resolve(filePath)) ?? [];
  assert.equal(diagnostics.length, 0, `Expected ALLOWED (${description}), but oxlint reported:\n${JSON.stringify(diagnostics, null, 2)}`);
}

function assertBlocked(description, filePath, diagnosticsByFile, expectedRule) {
  const diagnostics = diagnosticsByFile.get(path.resolve(filePath)) ?? [];
  assert.ok(diagnostics.length > 0, `Expected BLOCKED (${description}), but oxlint reported zero diagnostics.`);
  if (expectedRule) {
    const matched = diagnostics.some((d) => (d.code ?? '').includes(expectedRule) || (d.message ?? '').includes(expectedRule));
    assert.ok(
      matched,
      `Expected diagnostics for "${description}" to include "${expectedRule}", got:\n${JSON.stringify(diagnostics, null, 2)}`,
    );
  }
}

async function removeFixtures() {
  await Promise.all(fixtureDirectories.map((directory) => rm(directory, { force: true, recursive: true })));

  for (const directory of parentsCreatedByTest.reverse()) {
    try {
      await rmdir(directory);
    } catch (error) {
      if (error?.code !== 'ENOTEMPTY' && error?.code !== 'ENOENT') {
        throw error;
      }
    }
  }
}

try {
  const targetSource = 'export type Target = true;\nexport const target = true;\n';

  await Promise.all([
    writeFixture(`shared/${fixtureName}/target.ts`, targetSource),
    writeFixture(`admin/${fixtureName}/target.ts`, targetSource),
    writeFixture(`client/${fixtureName}/target.ts`, targetSource),
    writeFixture(`server/routes/${fixtureName}/target.ts`, targetSource),
    writeFixture(`server/components/${fixtureName}/target.ts`, targetSource),
    writeFixture(`server/libs/${fixtureName}/target.ts`, targetSource),
    writeFixture(`server/utils/${fixtureName}/target.ts`, targetSource),
    writeFixture(`server/features/${fixtureName}/server/target.ts`, targetSource),
    writeFixture(`server/features/${fixtureName}/controllers/target.ts`, targetSource),
    writeFixture(`server/features/${fixtureName}/repositories/target.ts`, targetSource),
    writeFixture(`server/features/${fixtureName}/services/target.ts`, targetSource),
    writeFixture(`server/features/${fixtureName}/types/target.ts`, targetSource),
    writeFixture(`server/features/${fixtureName}/utils/target.ts`, targetSource),
  ]);

  const cases = [
    // --- Runtime zone wall: src/shared ---
    {
      name: 'shared may import other shared modules',
      allowed: true,
      file: `shared/${fixtureName}/ok.ts`,
      code: `import { target } from './target';\nexport const v = target;\n`,
    },
    {
      name: 'shared must not import server',
      allowed: false,
      file: `shared/${fixtureName}/bad-server.ts`,
      code: `import { target } from '@/server/utils/${fixtureName}/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'shared must not import admin',
      allowed: false,
      file: `shared/${fixtureName}/bad-admin.ts`,
      code: `import { target } from '@/admin/${fixtureName}/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'shared must not use browser window global',
      allowed: false,
      file: `shared/${fixtureName}/bad-window.ts`,
      code: `export const href = window.location.href;\n`,
      match: 'no-restricted-globals',
    },

    // --- Runtime zone wall: src/server ---
    {
      name: 'server must not import admin',
      allowed: false,
      file: `server/routes/${fixtureName}/bad-admin.ts`,
      code: `import { target } from '@/admin/${fixtureName}/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'server must not import react',
      allowed: false,
      file: `server/routes/${fixtureName}/bad-react.ts`,
      code: `import { useState } from 'react';\nexport const v = useState;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'server must not use browser document global',
      allowed: false,
      file: `server/routes/${fixtureName}/bad-dom.ts`,
      code: `export const title = document.title;\n`,
      match: 'no-restricted-globals',
    },

    // --- Runtime zone wall: src/admin & src/client ---
    {
      name: 'admin may import shared',
      allowed: true,
      file: `admin/${fixtureName}/ok-shared.ts`,
      code: `import { target } from '@/shared/${fixtureName}/target';\nexport const v = target;\n`,
    },
    {
      name: 'admin (outside api/) must not import server',
      allowed: false,
      file: `admin/${fixtureName}/bad-server.ts`,
      code: `import type { ApiRoutes } from '@/server/types/api';\nexport type R = ApiRoutes;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'admin must not import node:* modules',
      allowed: false,
      file: `admin/${fixtureName}/bad-node.ts`,
      code: `import path from 'node:path';\nexport const sep = path.sep;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'admin/api may type-import @/server/types/api',
      allowed: true,
      file: `admin/api/${fixtureName}/ok-api-type.ts`,
      code: `import type { ApiRoutes } from '@/server/types/api';\nexport type R = ApiRoutes;\n`,
    },
    {
      name: 'admin/api must not import non-type-api server modules',
      allowed: false,
      file: `admin/api/${fixtureName}/bad-server-route.ts`,
      code: `import { apiRoutes } from '@/server/routes/api';\nexport const r = apiRoutes;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'client must not import server',
      allowed: false,
      file: `client/${fixtureName}/bad-server.ts`,
      code: `import { target } from '@/server/utils/${fixtureName}/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },

    // --- Non-canonical parent traversal ---
    {
      name: 'non-canonical parent traversal is blocked',
      allowed: false,
      file: `server/routes/${fixtureName}/bad-traversal.ts`,
      code: `import { target } from '@/server/utils/../libs/${fixtureName}/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },

    // --- Server feature privacy & layer walls ---
    {
      name: 'route may import feature server composition root',
      allowed: true,
      file: `server/routes/${fixtureName}/ok-feature-server.ts`,
      code: `import { target } from '@/server/features/${fixtureName}/server/target';\nexport const v = target;\n`,
    },
    {
      name: 'route must not import feature private repository',
      allowed: false,
      file: `server/routes/${fixtureName}/bad-feature-repo.ts`,
      code: `import { target } from '@/server/features/${fixtureName}/repositories/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'server utils must not import server libs',
      allowed: false,
      file: `server/utils/${fixtureName}/bad-lib.ts`,
      code: `import { target } from '@/server/libs/${fixtureName}/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'admin utils must not import admin api',
      allowed: false,
      file: `admin/utils/${fixtureName}/bad-api.ts`,
      code: `import { apiClient } from '@/admin/api/client';\nexport const c = apiClient;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'server libs must not import feature server',
      allowed: false,
      file: `server/libs/${fixtureName}/bad-feature.ts`,
      code: `import { target } from '@/server/features/${fixtureName}/server/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'repository may import server libs',
      allowed: true,
      file: `server/features/${fixtureName}/repositories/ok-lib.ts`,
      code: `import { target } from '@/server/libs/${fixtureName}/target';\nexport const v = target;\n`,
    },
    {
      name: 'repository must not import controller',
      allowed: false,
      file: `server/features/${fixtureName}/repositories/bad-controller.ts`,
      code: `import { target } from '../controllers/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'repository must not import service',
      allowed: false,
      file: `server/features/${fixtureName}/repositories/bad-service.ts`,
      code: `import { target } from '../services/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'service must not import repository',
      allowed: false,
      file: `server/features/${fixtureName}/services/bad-repo.ts`,
      code: `import { target } from '../repositories/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'controller may type-import repository contract',
      allowed: true,
      file: `server/features/${fixtureName}/controllers/ok-repo-type.ts`,
      code: `import type { Target } from '../repositories/target';\nexport type T = Target;\n`,
    },
    {
      name: 'controller must not import server composition root',
      allowed: false,
      file: `server/features/${fixtureName}/controllers/bad-server.ts`,
      code: `import { target } from '../server/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
    {
      name: 'controller must not import routes',
      allowed: false,
      file: `server/features/${fixtureName}/controllers/bad-route.ts`,
      code: `import { target } from '@/server/routes/${fixtureName}/target';\nexport const v = target;\n`,
      match: 'no-restricted-imports',
    },
  ];

  const written = await Promise.all(
    cases.map(async (testCase) => ({
      ...testCase,
      absolutePath: await writeFixture(testCase.file, testCase.code),
    })),
  );

  const diagnosticsByFile = lintAll(written.map((testCase) => testCase.absolutePath));

  for (const testCase of written) {
    if (testCase.allowed) {
      assertAllowed(testCase.name, testCase.absolutePath, diagnosticsByFile);
    } else {
      assertBlocked(testCase.name, testCase.absolutePath, diagnosticsByFile, testCase.match);
    }
  }

  console.log(`PASS: ${written.length} architectural import & boundary checks verified.`);
} finally {
  await removeFixtures();
}
