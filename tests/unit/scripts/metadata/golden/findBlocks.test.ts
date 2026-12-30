/**
 * @fileoverview Tests the block search.
 *
 * @module tests/unit/scripts/metadata/golden/findBlocks.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  findBlocks,
  findComponents,
} from '@scripts/metadata/golden/findBlocks';
import { describe, expect, it } from 'vitest';
import { golden } from './goldenFixture';

const { blocks } = golden(
  '# A\n\n<Feature>\n\n### B\n\n<Trait>\n\n#### C\n\n</Trait>\n\n</Feature>\n\n<Trait>\n\n### D\n\n</Trait>\n',
);

describe('findBlocks', () => {
  it('finds nested blocks in source order', () => {
    expect(
      findComponents(blocks, 'Feature', 'Trait').map(
        ({ heading }) => heading?.text,
      ),
    ).toEqual(['B', 'C', 'D']);
  });

  it('finds by any test', () => {
    expect(findBlocks(blocks, ({ line }) => line === 3)).toHaveLength(1);
  });
});
