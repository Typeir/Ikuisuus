/**
 * @fileoverview Unit tests for the features of a stat block.
 *
 * @module tests/unit/scripts/metadata/monster/readFeatures.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { MonsterFeature } from '@/lib/types/feature';
import { findComponents } from '@scripts/metadata/golden/findBlocks';
import { sourceLines } from '@scripts/metadata/golden/views';
import { boundariesOf } from '@scripts/metadata/monster/outline';
import { featureId, readFeatures } from '@scripts/metadata/monster/readFeatures';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from '../golden/goldenFixture';

/**
 * Features of a monster with the given body.
 *
 * @param {string} body - Body of the monster
 * @returns {MonsterFeature[]} Features
 */
function features(body: string): MonsterFeature[] {
  const { slug, blocks } = golden(
    `# Beast\n\n<Monster defence="10">\n\n${body}\n\n</Monster>`,
    'monster',
  );
  return readFeatures(findComponents(blocks, 'Monster')[0], {
    slug,
    blocks,
    lines: sourceLines(blocks),
    boundaries: boundariesOf(blocks),
    sharedData: SHARED_DATA,
  });
}

describe('featureId', () => {
  it('joins the slug and the name', () => {
    expect(featureId('beast', 'Storm of Claws!')).toBe('beast/storm-of-claws');
  });
});

describe('readFeatures', () => {
  it('links a multiattack to the attacks it names', () => {
    const [multiattack, claw] = features(
      '## Actions\n\n<Action>\n\n#### Multiattack\n\nIt makes two claw attacks.\n\n</Action>\n\n<Attack accuracy="+7" reach="[= 1 stride =]">\n\n#### Claw\n\nOn a hit, 7 ([% 2d6 slashing %]).\n\n</Attack>',
    );
    expect(multiattack.multiattack_refs).toEqual([{ id: claw.id, count: 2 }]);
    expect(claw).toMatchObject({ damage: '2d6', damageType: 'slashing' });
    expect(claw.tags).toContain('damage:slashing');
  });

  it('reads the cost of a deed off its name', () => {
    const [deed] = features(
      '## Deeds\n\n### Act\n\n- **Overrun (Costs 2 Deeds).** It moves.',
    );
    expect(deed).toMatchObject({
      name: 'Overrun',
      heading: 'Overrun (Costs 2 Deeds)',
      legendary_deed: { category: 'act', cost: 2 },
    });
  });

  it('links a phase to the features it adds', () => {
    const [phase, added] = features(
      '## Deeds\n\n### Phase\n\n#### Bloodied (50%)\n\nIt rages.\n\n#### Frenzy\n\nIt bites.',
    );
    expect(phase.phase).toMatchObject({
      hp_threshold: 50,
      features_added: ['Frenzy'],
    });
    expect(added.flags).toContain('phase_added');
  });

  it('gives a component the stats of the statlet inside it', () => {
    const [plating] = features(
      '## Traits\n\n<Meta target="generator" type="feature" featureId="test.monster/plating" customHandler="destructible_component" />\n\n<Trait>\n\n#### Plating\n\nIt has 4 platings.\n\n<Statlet kind="object" defence="30" hitPoints="100">\n\n##### Plate\n\n</Statlet>\n\n</Trait>',
    );
    expect(plating.meta).toMatchObject({
      componentDefence: '30',
      componentHP: '100',
      componentCount: '4',
    });
  });
});
