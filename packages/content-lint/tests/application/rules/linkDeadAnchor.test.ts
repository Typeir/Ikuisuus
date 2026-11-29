/**
 * @fileoverview Tests the rule warning about fragments that match no anchor.
 * @module tests/application/rules/linkDeadAnchor.test
 */
import { describe, expect, it } from 'vitest';

import { linkDeadAnchor } from '../../../src/application/rules/linkDeadAnchor.ts';
import { lintBody } from '../../helpers/fixture.ts';

describe('linkDeadAnchor', () => {
  it('warns when the fragment is no heading of the target page', () => {
    const diagnostics = lintBody('[a](/rules/conditions#blinded) [b](/rules/conditions#dazed)', linkDeadAnchor);
    expect(diagnostics.map((diagnostic) => diagnostic.message)).toEqual([expect.stringContaining('#dazed')]);
  });

  it('checks a fragment on the file itself and anchors from title attributes', () => {
    const body = '## Here\n\n<Feature title="Chalice" />\n\n[a](#here) [b](#chalice) [c](#gone)';
    expect(lintBody(body, linkDeadAnchor)).toHaveLength(1);
  });
});
