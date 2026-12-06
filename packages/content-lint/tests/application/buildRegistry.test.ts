/**
 * @fileoverview Tests routes and keyword entries of the registry and its parity
 * with the produced-key extractor.
 * @module tests/application/buildRegistry.test
 */
import { describe, expect, it } from 'vitest';

import { keywordsOf, routesOf } from '../../src/application/buildRegistry.ts';
import { entriesNamed, resolveKeyword } from '../../src/application/rules/support.ts';
import { scoped } from '../../src/domain/registry.ts';
import { extractProducedKeys } from '../../src/grammar/producedKeys.ts';
import { BASE_FILES, fixture } from '../helpers/fixture.ts';

describe('routesOf', () => {
  it('lists the route without and with the type suffix', () => {
    expect(routesOf('en/rules/steel/conditions.rule.mdx')).toEqual(['/rules/steel/conditions', '/rules/steel/conditions.rule']);
  });

  it('gives a quarantined file the routes of its live counterpart', () => {
    expect(routesOf('quarantine/en/monsters/albedo.sheet.mdx')).toEqual(routesOf('en/monsters/albedo.sheet.mdx'));
  });

  it('adds the folder route for a folder-named file and for main', () => {
    expect(routesOf('en/vocations/berserker/berserker.vocation.mdx')[0]).toBe('/vocations/berserker');
    expect(routesOf('en/rules/main.mdx')).toEqual(['/rules', '/rules/main']);
  });
});

describe('keywordsOf', () => {
  it('produces the same keys as the produced-key extractor', () => {
    const tree = fixture();
    for (const [path, text] of Object.entries(BASE_FILES)) {
      expect(keywordsOf(tree.get(path)).map((entry) => entry.key).sort()).toEqual(extractProducedKeys(text));
    }
  });

  it('records depth, anchor and term of each entry', () => {
    const entries = keywordsOf(fixture().get('en/rules/conditions.rule.mdx'));
    expect(entries.find((entry) => entry.value === 'conditions')?.depth).toBe(1);
    expect(entries.find((entry) => entry.value === 'blinded')).toMatchObject({ namespace: 'condition', term: 'Blinded', anchor: 'blinded', depth: 2 });
  });
});

describe('buildRegistry', () => {
  const tree = fixture({ 'en/vocations/monk/monk.vocation.mdx': '# Monk\n', 'en/vocations/monk.note.mdx': '# Note\n' });

  it('indexes pages by path and by every route', () => {
    expect(tree.registry.pages.get('en/spells/fly.spell.mdx')?.route).toBe('/spells/fly');
    expect(tree.registry.routes.get(scoped('en', '/spells/fly.spell'))?.path).toBe('en/spells/fly.spell.mdx');
  });

  it('lets an exact file win a route over a folder index', () => {
    expect(tree.registry.routes.get(scoped('en', '/vocations/monk'))?.path).toBe('en/vocations/monk.note.mdx');
  });

  it('resolves keywords by namespace and slug, case and spacing folded', () => {
    expect(resolveKeyword(tree.registry, 'en', 'condition', 'Blinded')?.anchor).toBe('blinded');
    expect(resolveKeyword(tree.registry, 'en', undefined, 'difficult  terrain')?.path).toBe('en/rules/movement.rule.mdx');
    expect(resolveKeyword(tree.registry, 'en', undefined, 'blinded')).toBeUndefined();
    expect(resolveKeyword(tree.registry, 'fi', 'condition', 'blinded')).toBeUndefined();
  });

  it('finds every namespace that defines a value', () => {
    expect(entriesNamed(tree.registry, 'en', 'stunned').map((entry) => entry.namespace)).toEqual(['condition']);
  });
});
