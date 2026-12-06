/**
 * @fileoverview Tests the comment listing and the cutting of a source file.
 *
 * @module tests/unit/scripts/utils/comments/sourceComments.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import {
  listComments,
  parseSource,
} from '../../../../../scripts/utils/comments/sourceComments.mjs';
import { cutComments } from '../../../../../scripts/utils/comments/lengthBudget.mjs';

describe('listComments', () => {
  it('lists every kind of comment in source order', () => {
    const source = `/** Doc. */
const a = 1; // trailing
/* block */
const b = <p>{/* jsx */}</p>;
const c = '// string';
`;
    expect(
      listComments(parseSource(source, 'x.tsx')).map(({ text }) => text),
    ).toEqual(['/** Doc. */', '// trailing', '/* block */', '/* jsx */']);
  });
});

const MONSTER = `/**
 * Header slots of a monster. The six ability scores are written as scores
 * alone; the card derives each modifier, so no sheet hand-maintains a number
 * arithmetic already knows. \`tierBonus\` derives from \`lethality\` on the same
 * principle and is written only where a sheet overrides it. \`saveDc\` is the
 * one fixed DC a sheet's effects share, and it is a number: a DC that is a
 * formula belongs in the prose of the block that uses it.
 */`;

describe('cutting a source file', () => {
  it('cuts every JSDoc block in a file and counts them', () => {
    const source = `${MONSTER}
export const A = 1;

/** One. Two. */
export const B = 2;

/** Only one sentence. */
export const C = 3;
`;
    const result = cutComments(source, 'x.ts');
    expect(result.count).toBe(2);
    expect(result.changed).toBe(true);
    expect(result.text).toBe(`/**
 * Header slots of a monster.
 */
export const A = 1;

/** One. */
export const B = 2;

/** Only one sentence. */
export const C = 3;
`);
  });

  it('leaves plain comments, strings, templates, regexes and JSX text alone', () => {
    const source = `// Line comment. Stays. /** not a doc. Nope. */
/* Block. Stays. */
const s = '/** in string. Stays. */';
const t = \`
/**
 * Fixture. Stays whole.
 */
\${1}
/** Second fixture. Stays. */
\`;
const r = /\\/\\*\\*. x. \\*\\//;
const j = <div>/** jsx text. Stays. */</div>;
/** Real. Cut. */
export const x = { s, t, r, j };
`;
    const result = cutComments(source, 'x.tsx');
    expect(result.count).toBe(1);
    expect(result.text).toBe(source.replace('/** Real. Cut. */', '/** Real. */'));
  });

  it('reports an untouched file', () => {
    const source = '/** Fine. */\nexport const a = 1;\n';
    expect(cutComments(source, 'a.mjs')).toEqual({ text: source, changed: false, count: 0 });
  });
});
