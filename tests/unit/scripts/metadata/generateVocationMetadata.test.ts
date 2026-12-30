/**
 * @fileoverview Tests the vocation projection.
 *
 * @module tests/unit/scripts/metadata/generateVocationMetadata.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  parseVocationFile,
  projectVocation,
} from '@scripts/metadata/generateVocationMetadata';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from './golden/goldenFixture';

const PAGE = `---
source: Ikuisuus
grants:
  Rage:
    - weapon:martial
---

# Berserker

A warrior of rage.

---

<Vocation primaryAbility="Strength" hitDie="d12 per Berserker level" saves="Strength and Constitution">

## Core Berserker Traits

<Progression feats="4" levels="4">
  <Column label="Rages" values="2, 2, 3, 3" />
</Progression>

<Feature level="1">

## Rage

Everything in the [= 2 stride =] sphere saves WIS or is [# kw:condition:frightened #].

</Feature>

<Feature level="2">

## Danger Sense

You sense danger.

</Feature>

</Vocation>
`;

const CASTER = PAGE.replace('feats="4"', 'casting="half" feats="4"').replace(
  'You sense danger.',
  '**WIS** is your casting ability.',
);

/**
 * Projects a source.
 *
 * @param {string} source - MDX source
 * @returns {Record<string, unknown>} Vocation metadata
 */
function project(source: string): Record<string, unknown> {
  return projectVocation(
    golden(source, 'vocation'),
    'src/content/en/character-creation/vocations/berserker/berserker.vocation.mdx',
    SHARED_DATA,
  );
}

describe('projectVocation', () => {
  it('reads the traits off the slots', () => {
    expect(project(PAGE)).toMatchObject({
      slug: 'berserker',
      title: 'Berserker',
      description: 'A warrior of rage.',
      archetype: 'Martial',
      primaryAbility: ['Strength'],
      hitDie: 12,
      savingThrows: ['Strength', 'Constitution'],
      link: '/library/character-creation/vocations/berserker/main',
    });
  });

  it('places each feature of the progression on the page', () => {
    const features = project(PAGE).features as Array<Record<string, unknown>>;
    expect(features).toHaveLength(3);
    expect(features[0]).toMatchObject({
      level: 1,
      name: 'Rage',
      heading: '1st Level – Rage',
      anchor: '1st-level-rage',
      startLine: 24,
      endLine: 26,
    });
    expect(features[2]).toEqual({ level: 4, name: 'Feat', anchor: 'feat' });
  });

  it('tags a feature from its own save clause', () => {
    const [rage, sense] = project(PAGE).features as Array<{ tags?: string[] }>;
    expect(rage.tags).toEqual(
      expect.arrayContaining(['save:wis', 'condition:frightened']),
    );
    expect(sense.tags ?? []).not.toContain('save:wis');
  });

  it('takes the grants of the frontmatter', () => {
    const [rage] = project(PAGE).features as Array<{ grants?: string[] }>;
    expect(rage.grants).toEqual(['weapon:martial']);
  });

  it('reads the spellcasting of a caster', () => {
    const record = project(CASTER);
    expect(record.archetype).toBe('Third Caster');
    expect(record.spellcasting).toEqual({
      ability: 'Wisdom',
      progression: 'Third',
    });
  });

  it('refuses a file that is not there', async () => {
    await expect(
      parseVocationFile('src/content/en/none.vocation.mdx', SHARED_DATA),
    ).rejects.toThrow('ENOENT');
  });
});
