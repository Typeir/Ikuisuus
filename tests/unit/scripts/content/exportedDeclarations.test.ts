/**
 * @fileoverview Tests which exported declarations count as undocumented.
 *
 * @module tests/unit/scripts/content/exportedDeclarations.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { findUndocumentedExports } from '../../../../.github/scripts/exportedDeclarations';
import { parseSource } from '../../../../scripts/utils/comments/sourceComments.mjs';

/**
 * Lists the undocumented exports of a source text.
 *
 * @param {string} code - TypeScript source
 * @returns {string[]} Their names
 */
function namesIn(code: string): string[] {
  return findUndocumentedExports(parseSource(code, 'probe.ts')).map(
    ({ name }) => name,
  );
}

describe('findUndocumentedExports', () => {
  it.each([
    ['export const a = 1;', ['a']],
    ['export const a = 1, b = 2;', ['a', 'b']],
    ['export function run() {}', ['run']],
    ['export class Box {}', ['Box']],
    ['export interface Row { id: string }', ['Row']],
    ['export type Id = string;', ['Id']],
    ['export enum Side { Left }', ['Side']],
    ['const a = 1;\nexport { a };', ['a']],
    ['const a = 1;\nexport { a as b };', ['a']],
    ['const a = 1;\nexport default a;', ['a']],
    ['export default {};', ['default']],
    ['export default function () {}', ['default']],
    ['/** */\nexport const a = 1;', ['a']],
    ['/** @fileoverview File. */\nexport const a = 1;', ['a']],
  ])('finds %s', (code, names) => {
    expect(namesIn(code)).toEqual(names);
  });

  it.each([
    '/** One. */\nexport const a = 1;',
    '/** One. */\nconst a = 1;\nexport { a };',
    '/** One. */\nexport default {};',
    'const a = 1;',
    "export * from './a';",
    "export { a } from './a';",
    '/** First. */\nexport function f(a: string): void;\nexport function f(a: number): void;\nexport function f() {}',
  ])('allows %s', (code) => {
    expect(namesIn(code)).toEqual([]);
  });

  it('gives the line of the declaration', () => {
    const source = parseSource('\n\nexport const a = 1;', 'probe.ts');
    expect(findUndocumentedExports(source)).toEqual([{ line: 3, name: 'a' }]);
  });
});
