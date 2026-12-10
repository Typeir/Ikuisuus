/**
 * @fileoverview Unit tests for the vocation element reader.
 *
 * @module tests/unit/src/modules/labs-trees/infrastructure/vocationElements.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { parseMdxElements } from '@/modules/labs-trees/infrastructure/mdxElements';
import {
  readVocation,
  talentSlug,
} from '@/modules/labs-trees/infrastructure/vocationElements';

const SOURCE = `
<TreeVocation slug="v" name="Vee" casting="half" specLabel="Path" listed="3, 6" picks="3, 3, 6" anyTreeBuilds={12} spellCount={4} spellForms="blast 3, path 1">

<AspectCandidate group="damage">Fire everywhere.</AspectCandidate>

<TreeSpec name="Order of Ash" slug="ash" builds={1} buildsWithFree={2}>
  <Talent name="Spark" level={3} cost={2} why="a full feature" damage="fire 2">Lights things.</Talent>
  <Talent name="Extended Assault" level={6} cost={3} why="heavy" needs="Spark" ruled="Spark" leansOn="Ash's Will" damage="fire 1, cold 1">Hits twice.</Talent>
  <GrantedFeature name="Ash Spells" level={3}>Always prepared.</GrantedFeature>
  <BeyondFeature name="Phoenix" level={20} damage="fire 4">Rises.</BeyondFeature>
</TreeSpec>

<TreeSpec name="Frost" builds={0} buildsWithFree={1}>
  <Talent name="Chill" level={6} cost={1} why="a ribbon" damage="cold 3" />
  <GrantedFeature name="ash spells" level={3} />
</TreeSpec>

</TreeVocation>
`;

describe('talentSlug', () => {
  it('unifies apostrophes and joins words with dashes', () => {
    expect(talentSlug(' Nature’s Ward! ')).toBe('nature-s-ward');
  });
});

describe('readVocation', () => {
  const v = readVocation(parseMdxElements(SOURCE)[0]);

  it('reads the vocation attributes and pick slots', () => {
    expect(v).toMatchObject({
      slug: 'v',
      name: 'Vee',
      casting: 'half',
      specLabel: 'Path',
      listedLevels: [3, 6],
      slotLevels: [3, 6],
      picksPerSlot: { 3: 2, 6: 1 },
      slots: [3, 3, 6],
      stats: { cross: 12, crossCapped: false },
      spellCount: 4,
      spellForms: { blast: 3, path: 1 },
      aspects: [{ group: 'damage', why: 'Fire everywhere.' }],
    });
  });

  it('reads talents with ids, prerequisites and draft costs', () => {
    expect(v.specs[0].slug).toBe('ash');
    expect(v.specs[1].slug).toBe('frost');
    expect(v.specs[0].talents[1]).toEqual({
      id: 'order-of-ash--extended-assault',
      name: 'Extended Assault',
      spec: 'Order of Ash',
      level: 6,
      first: 'Hits twice.',
      damage: { fire: 1, cold: 1 },
      hard: ['order-of-ash--spark'],
      soft: ['order-of-ash--ash-s-will'],
      ruled: ['order-of-ash--spark'],
      cost: 3,
      costWhy: 'heavy',
    });
    expect(v.specs[1].talents[0].first).toBe('');
    expect(v.specs[0].auto[0].id).toBe('order-of-ash--ash-spells');
    expect(v.specs[0].builds).toEqual({ own: 1, ownFree: 2 });
  });

  it('derives damage, extended assault, loose capstones, out-of-reach and shared features', () => {
    expect(Object.entries(v.damage)).toEqual([
      ['cold', 4],
      ['fire', 3],
    ]);
    expect(v.extendedAssault).toEqual(['Order of Ash']);
    expect(v.standaloneCaps).toEqual(['Chill (Frost)']);
    expect(v.excluded.map((e) => [e.id, e.level])).toEqual([
      ['order-of-ash--phoenix', 20],
    ]);
    expect(v.shared).toEqual(['ash spells']);
  });

  it('reads a vocation with no trees and no casting', () => {
    const [el] = parseMdxElements(
      '<TreeVocation slug="s" name="S" specLabel="Class" listed="3" picks="3" anyTreeBuilds={0} anyTreeCapped spellCount={0} />',
    );
    expect(readVocation(el)).toMatchObject({
      casting: null,
      specs: [],
      stats: { cross: 0, crossCapped: true },
      damage: {},
      spellForms: {},
      standaloneCaps: [],
      shared: [],
    });
  });
});
