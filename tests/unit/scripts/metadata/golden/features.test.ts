/**
 * @fileoverview Tests the search for named features.
 *
 * @module tests/unit/scripts/metadata/golden/features.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  blockFeatures,
  bulletFeatures,
} from '@scripts/metadata/golden/features';
import { sourceLines } from '@scripts/metadata/golden/views';
import { describe, expect, it } from 'vitest';
import { golden } from './goldenFixture';

const { blocks } = golden(
  '# Feat\n\n- **Swift.** You move.\n  Twice.\n\n- plain\n\n<Feature\n  cost="Reaction">\n\n### Parry\n\nText.\n\n</Feature>\n',
  'feat',
);

describe('named features', () => {
  it('finds blocks from the opening to the closing tag', () => {
    expect(blockFeatures(blocks)).toMatchObject([
      { name: 'Parry', startLine: 8, endLine: 15 },
    ]);
  });

  it('finds bold bullets up to the last line of text', () => {
    expect(bulletFeatures(blocks, sourceLines(blocks))).toMatchObject([
      { name: 'Swift', startLine: 3, endLine: 4 },
    ]);
  });
});
