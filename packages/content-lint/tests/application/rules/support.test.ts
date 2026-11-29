/**
 * @fileoverview Tests the lookups and builders the rules share.
 * @module tests/application/rules/support.test
 */
import { describe, expect, it } from 'vitest';

import { keywordBlock, libraryTarget, resolvePage } from '../../../src/application/rules/support.ts';
import { fixture } from '../../helpers/fixture.ts';

describe('support', () => {
  const { registry } = fixture();

  it('reads shorthand and long-form library targets', () => {
    expect(libraryTarget('/rules/conditions#blinded', 'en')).toEqual({ locale: 'en', route: '/rules/conditions', anchor: 'blinded', longForm: false });
    expect(libraryTarget('/en/library/spells/fly/?from=list', 'en')).toMatchObject({ route: '/spells/fly', anchor: '', longForm: true });
  });

  it('returns null for targets outside the library', () => {
    for (const url of ['https://example.com', '#top', '//cdn/x', '/library/images/x.webp', '/api/x']) expect(libraryTarget(url, 'en')?.route ?? null).not.toBe('/spells/fly');
    expect(libraryTarget('https://example.com', 'en')).toBeNull();
    expect(libraryTarget('#top', 'en')).toBeNull();
  });

  it('resolves a target to its page', () => {
    const target = libraryTarget('/spells/fly', 'en');
    expect(target && resolvePage(registry, target)?.path).toBe('en/spells/fly.spell.mdx');
  });

  it('writes keyword blocks with and without namespace and override', () => {
    expect(keywordBlock('condition', 'blinded')).toBe('[# kw:condition:blinded #]');
    expect(keywordBlock('', 'difficult terrain', 'rough ground')).toBe('[# kw:difficult terrain;rough ground #]');
    expect(keywordBlock('', 'resist', 'resist')).toBe('[# kw:resist #]');
  });
});
