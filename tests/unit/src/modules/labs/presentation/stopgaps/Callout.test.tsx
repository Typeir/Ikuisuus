/**
 * @fileoverview Callout tests
 * @description Checks the tone class, the tag and the text of a callout.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/Callout
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Callout } from '@/modules/labs/presentation/stopgaps/Callout';

describe('Callout', () => {
  it('renders the tag before the text', () => {
    const { container } = render(
      <Callout tone='draft' tag='Claude'>
        A proposal.
      </Callout>,
    );
    expect(container.textContent).toBe('ClaudeA proposal.');
    expect(screen.getByText('Claude').tagName).toBe('B');
    expect(container.firstElementChild?.className).toContain('draft');
  });

  it('renders without a tag', () => {
    const { container } = render(<Callout tone='note'>Plain.</Callout>);
    expect(container.querySelector('b')).toBeNull();
    expect(container.textContent).toBe('Plain.');
  });
});
