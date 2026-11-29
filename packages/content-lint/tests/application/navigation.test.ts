/**
 * @fileoverview Tests hover and go-to-definition.
 * @module tests/application/navigation.test
 */
import { describe, expect, it } from 'vitest';

import { definitionAt, hoverAt, sectionText } from '../../src/application/navigation.ts';
import { fixture } from '../helpers/fixture.ts';

/** Path of the probe file. */
const PROBE = 'en/spells/probe.spell.mdx';

describe('navigation', () => {
  const body = 'A [# kw:condition:blinded #] foe, [x](/rules/movement#difficult-terrain), [% 2d6 +1 fire %], [# kw:nope #].';
  const tree = fixture({ [PROBE]: body });
  const document = tree.get(PROBE);
  const lookup = (path: string) => tree.documents.find((candidate) => candidate.path === path);

  it('extracts a section up to the next heading of the same level', () => {
    expect(sectionText(tree.get('en/rules/conditions.rule.mdx'), 'blinded')).toBe('## Blinded\n\n- Cannot see.');
    expect(sectionText(tree.get('en/rules/conditions.rule.mdx'), 'missing')).toBe('');
  });

  it('jumps from a keyword to its heading and from a link to its section', () => {
    const keyword = definitionAt(document, body.indexOf('kw:condition'), tree.registry, lookup);
    expect(keyword?.path).toBe('en/rules/conditions.rule.mdx');
    expect(lookup(keyword?.path ?? '')?.text.slice(keyword?.span.start, keyword?.span.end)).toBe('## Blinded');
    const link = definitionAt(document, body.indexOf('/rules/movement'), tree.registry, lookup);
    expect(lookup(link?.path ?? '')?.text.slice(link?.span.start, link?.span.end)).toBe('## Difficult Terrain');
  });

  it('returns null where nothing resolves', () => {
    expect(definitionAt(document, 0, tree.registry, lookup)).toBeNull();
    expect(definitionAt(document, body.indexOf('kw:nope'), tree.registry, lookup)).toBeNull();
  });

  it('shows the section for a keyword and the average for a dice block', () => {
    expect(hoverAt(document, body.indexOf('kw:condition'), tree.registry, lookup)?.markdown).toContain('- Cannot see.');
    expect(hoverAt(document, body.indexOf('2d6'), tree.registry, lookup)?.markdown).toBe('Average **8**, range 3 to 13, fire.');
    expect(hoverAt(document, body.indexOf('kw:nope'), tree.registry, lookup)?.markdown).toContain('defined by no heading');
    expect(hoverAt(document, 0, tree.registry, lookup)).toBeNull();
  });
});
