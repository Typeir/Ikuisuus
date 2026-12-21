/**
 * @fileoverview TreesUrFuzz tests
 * @description Checks that a flagged number carries an asterisk and its band, and a plain number does not.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/turns/TreesUrFuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-20
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { UrBand } from '@/modules/labs-trees/domain/turns/urFuzz';
import { UrFuzz } from '@/modules/labs-trees/presentation/components/turns/TreesUrFuzz';

const BAND: UrBand = {
  name: 'Mind Blast',
  at: 44.2,
  lo: 40,
  hi: 50,
  yard: 36,
  fuzz: 0.33,
  flagged: true,
  by: [
    { build: 'Two-hander', total: 40 },
    { build: 'Warrior', total: 50 },
  ],
};

describe('UrFuzz', () => {
  it('renders a plain number when the spell is not flagged', () => {
    const { container } = render(
      <UrFuzz value='27.7' band={{ ...BAND, flagged: false }} />,
    );
    expect(container.textContent).toBe('27.7');
    expect(container.querySelector('[data-fuzz]')).toBeNull();
  });

  it('renders an asterisk and the band of a flagged spell', () => {
    const { container } = render(<UrFuzz value='44.2' band={BAND} />);
    const mark = container.querySelector('[data-fuzz]');
    expect(mark?.textContent?.startsWith('44.2*')).toBe(true);
    expect(mark?.getAttribute('tabindex')).toBe('0');
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.textContent).toContain('Score 1.11 to 1.39');
    expect(container.textContent).toContain('Two-hander 40, Warrior 50');
    expect(container.textContent).toContain('0.33 of it is AUr');
  });
});
