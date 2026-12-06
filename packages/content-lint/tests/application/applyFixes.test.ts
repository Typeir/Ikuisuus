/**
 * @fileoverview Tests fix application over one pass, with overlaps and at its
 * fixed point.
 * @module tests/application/applyFixes.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../src/application/applyFixes.ts';
import { lintBody } from '../helpers/fixture.ts';

describe('applyFixes', () => {
  it('applies every fix in one pass and counts them', () => {
    const body = 'It is stunned by [# kw:stunned #] via [a](/en/library/spells/fly).';
    const result = applyFixes(body, lintBody(body));
    expect(result.text).toBe('It is [# kw:condition:stunned #] by [# kw:condition:stunned #] via [a](/spells/fly).');
    expect(result.applied).toBe(3);
  });

  it('skips a fix that overlaps one already taken', () => {
    const edit = { span: { start: 0, end: 4 }, newText: 'X' };
    const diagnostics = [1, 2].map((index) => ({ ruleId: `r/${index}`, severity: 'error' as const, message: '', span: edit.span, fix: { title: '', edits: [edit] } }));
    expect(applyFixes('abcdef', diagnostics)).toEqual({ text: 'Xef', applied: 1 });
  });

  it('reaches a fixed point: a fixed file yields no further fix', () => {
    const body = 'It is Stunned near [_Blinded_](/en/library/rules/conditions#blinded) and [# kw:condition:Banishment #].';
    let text = body;
    for (let pass = 0; pass < 4; pass += 1) text = applyFixes(text, lintBody(text)).text;
    expect(lintBody(text).filter((diagnostic) => diagnostic.fix)).toEqual([]);
  });
});
