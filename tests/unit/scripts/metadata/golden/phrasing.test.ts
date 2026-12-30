/**
 * @fileoverview Tests the inline writer.
 *
 * @module tests/unit/scripts/metadata/golden/phrasing.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { sourceOf, writePhrase } from '@scripts/metadata/golden/phrasing';
import { describe, expect, it } from 'vitest';

describe('writePhrase', () => {
  it('writes markup to the markdown only', () => {
    const phrase = writePhrase([
      { type: 'strong', children: [{ type: 'text', value: 'Save' }] },
      { type: 'text', value: ' or [# kw:condition:prone #]' },
    ]);
    expect(phrase.markdown).toBe('**Save** or [# kw:condition:prone #]');
    expect(phrase.text).toBe('Save or ‹KEYWORD›');
    expect(phrase.atoms).toMatchObject([
      { kind: 'keyword', start: 8, end: 17, keyword: { value: 'prone' } },
    ]);
  });

  it('writes dice and units back as shortcodes', () => {
    const element = (
      name: string,
      attributes: Record<string, string>,
    ): Parameters<typeof writePhrase>[0][number] => ({
      type: 'mdxJsxTextElement',
      name,
      attributes: Object.entries(attributes).map(([key, value]) => ({
        type: 'mdxJsxAttribute',
        name: key,
        value,
      })),
    });
    expect(
      writePhrase([
        element('DiceRoll', { dice: '2d6', modifier: '+3', damageType: 'fire' }),
        { type: 'text', value: ' ' },
        element('Unit', { value: '1', denominator: '2', unit: 'stride' }),
      ]).markdown,
    ).toBe('[% 2d6 + 3 fire %] [= 1/2 stride =]');
  });

  it('marks a cited entity and drops it from the source text', () => {
    const phrase = writePhrase([
      { type: 'text', value: 'As ' },
      {
        type: 'link',
        url: '/en/library/spells/fireball',
        children: [{ type: 'text', value: 'Fireball' }],
      },
      { type: 'text', value: '.' },
    ]);
    expect(phrase.markdown).toBe('As [Fireball](/spells/fireball).');
    expect(phrase.text).toBe('As Fireball.');
    expect(sourceOf(phrase, { start: 0, end: phrase.text.length })).toBe('As .');
  });
});
