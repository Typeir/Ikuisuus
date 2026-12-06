/**
 * @fileoverview Tests for the ORM decorators check and its gate.
 *
 * @module tests/unit/scripts/content/checkOrmDecorators.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import * as core from '@mikro-orm/core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  findOrmDecorators,
  MIKRO_ORM_DECORATORS,
  runCheck,
} from '../../../../.github/scripts/checkOrmDecorators';
import { gate } from '../../../../.paw/gates/ormDecorators.gate';

/**
 * Time limit for tests that start other processes, which are slow on a busy machine.
 */
const PROCESS_TIMEOUT_MS = 30_000;

vi.setConfig({
  testTimeout: PROCESS_TIMEOUT_MS,
  hookTimeout: PROCESS_TIMEOUT_MS,
});

const BAD = "import { Collection, Entity } from '@mikro-orm/core';";

describe('findOrmDecorators', () => {
  it.each([
    [BAD, ['Entity']],
    ["import { Property as P } from '@mikro-orm/postgresql';", ['Property']],
    ["export { ManyToOne } from '@mikro-orm/core';", ['ManyToOne']],
    [
      "import * as orm from '@mikro-orm/core';\n@orm.Entity() class A {}",
      ['Entity'],
    ],
  ])('flags %s', (code, names) => {
    expect(findOrmDecorators(code).map(({ name }) => name)).toEqual(names);
  });

  it.each([
    "import { Collection, EntitySchema } from '@mikro-orm/core';",
    "import type { EntityManager } from '@mikro-orm/postgresql';",
    "import { OrmEntity } from '@/lib/db/orm/schema';",
    "import { Entity } from './entity';\nimport { Collection } from '@mikro-orm/core';",
  ])('allows %s', (code) => {
    expect(findOrmDecorators(code)).toEqual([]);
  });

  it('names only decorators the installed package exports', () => {
    const missing = [...MIKRO_ORM_DECORATORS].filter(
      (name) => !(name in core),
    );
    expect(missing).toEqual([]);
  });
});

describe('checkOrmDecorators', () => {
  let rootDir: string;

  beforeEach(() => {
    rootDir = mkdtempSync(path.join(tmpdir(), 'orm-decorators-'));
    execFileSync('git', ['init', '-q'], { cwd: rootDir });
    mkdirSync(path.join(rootDir, 'src/lib/db'), { recursive: true });
    writeFileSync(path.join(rootDir, 'src/clean.ts'), 'export const a = 1;');
    writeFileSync(path.join(rootDir, 'src/notes.mdx'), BAD);
  });

  afterEach(() => rmSync(rootDir, { recursive: true, force: true }));

  it('passes a clean tree', async () => {
    expect(await runCheck({ rootDir })).toMatchObject({
      passed: true,
      stats: { total_files_checked: 1 },
    });
  });

  it('finds a decorator in a nested file', async () => {
    writeFileSync(path.join(rootDir, 'src/lib/db/user.ts'), `\n${BAD}`);
    expect(await runCheck({ rootDir })).toMatchObject({
      passed: false,
      failures: [{ file: 'src/lib/db/user.ts', line: 2 }],
    });
  });

  it('reports through the gate', async () => {
    const result = await gate.check({
      rootDir: '/repo',
      mode: 'changed-only',
      changedFiles: null,
      staged: false,
      targetFiles: async () => ['src/a.ts'],
      readFile: async () => BAD,
      git: () => '',
    });
    expect(result).toMatchObject({
      gate: 'orm-decorators',
      passed: false,
      severity: 'critical',
      findings: [{ file: 'src/a.ts', line: 1 }],
    });
  });
});
