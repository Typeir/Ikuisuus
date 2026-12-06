/**
 * @fileoverview Tests order, severity overrides and clean input of the rule
 * runner.
 * @module tests/application/lintDocument.test
 */
import { describe, expect, it } from 'vitest';

import { lintBody } from '../helpers/fixture.ts';

describe('lintDocument', () => {
  const body = 'It is stunned by [# kw:stunned #] and [% 2d6 magical %].';

  it('orders findings by position', () => {
    const starts = lintBody(body).map((diagnostic) => diagnostic.span.start);
    expect(starts).toEqual([...starts].sort((left, right) => left - right));
    expect(lintBody(body).map((diagnostic) => diagnostic.ruleId)).toEqual(['keyword/bare-term', 'keyword/unresolved', 'dice/damage-type']);
  });

  it('applies a severity override and drops a rule set to off', () => {
    const diagnostics = lintBody(body, undefined, { severities: { 'keyword/bare-term': 'off', 'dice/damage-type': 'warning' } });
    expect(diagnostics.map((diagnostic) => `${diagnostic.ruleId}:${diagnostic.severity}`)).toEqual(['keyword/unresolved:error', 'dice/damage-type:warning']);
  });

  it('reports nothing for clean prose', () => {
    expect(lintBody('Deals [% 2d6 fire %] within [= 6 stride =] to a [# kw:condition:blinded #] target.')).toEqual([]);
  });
});
