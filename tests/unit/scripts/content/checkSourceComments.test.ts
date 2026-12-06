/**
 * @fileoverview Tests for the source comments check and its gate.
 *
 * @module tests/unit/scripts/content/checkSourceComments.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { runCheck } from '../../../../.github/scripts/checkSourceComments';
import { gate } from '../../../../.paw/gates/sourceComments.gate';
import {
  cutComments,
  SOURCE_EXTENSIONS,
  STYLE_EXTENSIONS,
} from '../../../../scripts/utils/comments/lengthBudget.mjs';

const LONG = '/** Reads a file. Returns null without one. */';

/**
 * Runs the check over one file in memory.
 *
 * @param {string} file - Root-relative path
 * @param {string} content - File content
 * @returns {Promise<string[]>} Rule and line of each finding
 */
async function findingsIn(file: string, content: string): Promise<string[]> {
  const { failures } = await runCheck({
    files: [file],
    readFile: async () => content,
  });
  return failures.map(({ rule, line }) => `${rule}:${line}`);
}

describe('comment-length', () => {
  it.each([
    ['src/a.ts', `\n${LONG}\nconst a = 1;`],
    ['scripts/a.mjs', `\n${LONG}\nconst a = 1;`],
    ['src/a.ts', '\n/** Reads a file: the one named. */\nconst a = 1;'],
    [
      'src/a.ts',
      '\n/** Reads one two three four five six seven eight nine ten eleven twelve, then stops. */\nconst a = 1;',
    ],
    ['src/a.scss', '\n/* Keeps the bar. Do not move it. */\n.a {}'],
  ])('flags %s with %s', async (file, content) => {
    expect(await findingsIn(file, content)).toEqual(['comment-length:2']);
  });

  it('accepts what the script leaves behind', async () => {
    const { text } = cutComments(`${LONG}\nconst a = 1;`, 'src/a.ts');
    expect(await findingsIn('src/a.ts', text)).toEqual([]);
  });

  it.each([
    'src/modules/world-sim/a.ts',
    'src/lib/components/worldSim/a.ts',
  ])('exempts the world sim file %s', async (file) => {
    expect(await findingsIn(file, `${LONG}\nconst a = 1;`)).toEqual([]);
  });
});

describe('no-inline-comments', () => {
  it.each([
    '// Plain',
    '/* Plain */',
    'const a = 1; // Trailing',
    'run(/* inline */ 1);',
    'const b = <p>{/* Label */}</p>;',
  ])('flags %s', async (code) => {
    expect(await findingsIn('src/a.tsx', code)).toEqual([
      'no-inline-comments:1',
    ]);
  });

  it('flags one in the world sim', async () => {
    expect(await findingsIn('src/modules/world-sim/a.ts', '// Plain')).toEqual([
      'no-inline-comments:1',
    ]);
  });

  it.each([
    '/** Number. */\nconst a = 1;',
    '// eslint-disable-next-line no-console',
    '// @ts-expect-error missing types',
    '/* paw:gate:antipatterns:any-type ignore-nextline */',
    'import(/* webpackIgnore: true */ name);',
    '// TODO: later',
    '// FIXME: later',
    '// HACK: for now',
    '// https://example.com/spec',
    '// region Types',
    '//#endregion',
    "const url = 'https://example.com'; const glob = '/* a */';",
  ])('allows %s', async (code) => {
    expect(await findingsIn('src/a.ts', code)).toEqual([]);
  });
});

describe('undocumented-export', () => {
  it('flags an export without JSDoc', async () => {
    expect(await findingsIn('src/a.ts', 'export const a = 1;')).toEqual([
      'undocumented-export:1',
    ]);
  });
});

describe('source-comments gate', () => {
  it('applies to every extension the length budget covers', () => {
    expect(gate.appliesTo).toEqual([...SOURCE_EXTENSIONS, ...STYLE_EXTENSIONS]);
  });

  it('reports critical findings', async () => {
    const result = await gate.check({
      rootDir: '/repo',
      mode: 'changed-only',
      changedFiles: null,
      staged: false,
      targetFiles: async () => ['src/a.ts'],
      readFile: async () => `${LONG}\nexport const a = 1; // One`,
      git: () => '',
    });
    expect(result).toMatchObject({
      gate: 'source-comments',
      passed: false,
      severity: 'critical',
      findings: [
        { rule: 'comment-length', severity: 'critical' },
        { rule: 'no-inline-comments', severity: 'critical' },
      ],
    });
  });
});
