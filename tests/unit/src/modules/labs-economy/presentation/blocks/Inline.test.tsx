/**
 * @fileoverview Unit tests for the atlas inline text marks.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/blocks/Inline.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  Gap,
  Heat,
  heatPercent,
  How,
  Nw,
  Pill,
  PriceStatus,
  Tint,
  Tip,
  Usual,
} from '@/modules/labs-economy/presentation/blocks/Inline';

describe('Inline', () => {
  it('renders each mark', () => {
    render(
      <div>
        <Usual>usual</Usual>
        <Gap>gap</Gap>
        <Pill>pill</Pill>
        <How>how</How>
        <Nw>nw</Nw>
        <Tint colour='gold'>tint</Tint>
        <PriceStatus kind='no market'>No market</PriceStatus>
        <Tip text={'a\nb'}>tip</Tip>
        <Heat colour='copper' value={2}>
          heat
        </Heat>
      </div>,
    );
    expect(screen.getByText('tint').tagName).toBe('SPAN');
    expect(screen.getByText('tint').getAttribute('style')).toContain(
      'var(--color-emphasis)',
    );
    expect(screen.getByText('No market').getAttribute('style')).toContain(
      'var(--color-secondary)',
    );
    expect(screen.getByText('tip')).toHaveAttribute('aria-description', 'a\nb');
    expect(screen.getByText('heat').getAttribute('style')).toContain('14%');
    expect(screen.getByText('nw').tagName).toBe('DIV');
    for (const t of ['usual', 'gap', 'pill', 'how'])
      expect(screen.getByText(t).tagName).toBe('SPAN');
  });

  it('caps the heat shade at 70 percent', () => {
    expect(heatPercent(1024)).toBe(70);
    expect(heatPercent(1)).toBe(0);
  });
});
