/**
 * @fileoverview Unit tests for the atlas block-level text marks.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/blocks/Notes.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  AtlasCard,
  Cards,
  Kv,
  Rung,
  Rungs,
  Sources,
} from '@/modules/labs-economy/presentation/blocks/Notes';

describe('Notes', () => {
  it('renders each block with its element', () => {
    render(
      <div>
        <Sources>
          <li id='smith'>source</li>
        </Sources>
        <Kv>
          <dt>term</dt>
          <dd>value</dd>
        </Kv>
        <Cards>
          <AtlasCard>card</AtlasCard>
        </Cards>
        <Rungs>
          <Rung colour='magic'>rung</Rung>
        </Rungs>
      </div>,
    );
    expect(screen.getByText('source').closest('ul')).not.toBeNull();
    expect(screen.getByText('term').closest('dl')).not.toBeNull();
    expect(screen.getByText('rung').getAttribute('style')).toContain(
      'var(--color-danger)',
    );
    expect(screen.getByText('card')).toBeInTheDocument();
  });
});
