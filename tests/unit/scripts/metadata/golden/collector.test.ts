/**
 * @fileoverview Tests the collector on small pages.
 *
 * @module tests/unit/scripts/metadata/golden/collector.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { describe, expect, it } from 'vitest';
import { golden } from './goldenFixture';

describe('collectPage', () => {
  it('nests components in source order with their lines', () => {
    const { blocks } = golden(
      '# Bolt\n\n<Spell level="1">\n\nLead.\n\n<Feature>\n\n### Fork\n\nIt forks.\n\n</Feature>\n\n</Spell>\n',
    );
    const [title] = blocks;
    const [spell] = title.blocks;
    const [feature] = spell.blocks;
    expect([title.heading?.text, spell.component, feature.component]).toEqual([
      'Bolt',
      'Spell',
      'Feature',
    ]);
    expect(feature).toMatchObject({
      line: 7,
      endLine: 13,
      heading: { line: 9, depth: 3, text: 'Fork' },
      prose: [{ line: 11, text: 'It forks.' }],
    });
  });

  it('gives slot elements to the nearest host', () => {
    const { blocks } = golden(
      '# A\n\n<Spell level="1">\n\n<Feature>\n<Cost>1 [# kw:repose #]</Cost>\n\n### B\n\nText.\n\n</Feature>\n\n</Spell>\n',
    );
    const [feature] = blocks[0].blocks[0].blocks;
    expect(feature.slots.cost).toMatchObject({
      text: '1 [# kw:repose #]',
      keywords: [{ value: 'repose' }],
    });
  });

  it('keeps an overcast on one line as a block with its clause', () => {
    const { blocks } = golden(
      '# A\n\n<Spell level="1">\n\n<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>\n\n</Spell>\n',
    );
    const [overcast] = blocks[0].blocks[0].blocks;
    expect(overcast).toMatchObject({
      component: 'Overcast',
      attributes: { per: '+1' },
      dice: [{ dice: '1d8' }],
    });
    expect(overcast.prose[0].sentences[0]).toMatchObject({
      text: 'the spell gains ‹DICE› damage.',
      source: 'the spell gains [% 1d8 %] damage.',
      clause: { rule: 'overcast' },
    });
  });

  it('takes the text beside a heading as its aside', () => {
    const { blocks } = golden('## Horns <span>2 BP</span>\n\nText.\n');
    expect(blocks[0].heading).toMatchObject({ text: 'Horns', aside: '2 BP' });
  });

  it('gives each sentence its own line', () => {
    const { blocks } = golden('# A\n\nOne.\nTwo **bold** words.\n');
    expect(
      blocks[0].prose[0].sentences.map(({ line, text }) => [line, text]),
    ).toEqual([
      [3, 'One.'],
      [4, 'Two bold words.'],
    ]);
  });
});
