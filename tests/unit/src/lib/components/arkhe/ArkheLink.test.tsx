/**
 * @fileoverview Tests for the link renderer handed to Arkhé.
 * @module tests/unit/src/lib/components/arkhe/ArkheLink
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { ArkheLink } from '@/lib/components/arkhe/ArkheLink';
import { render, screen } from '@testing-library/react';

describe('ArkheLink', () => {
  it('should render a routed link with the given address and attributes', () => {
    render(
      <ArkheLink href='/en/library/spells' className='pill' aria-label='Spells'>
        Spells
      </ArkheLink>,
    );
    const link = screen.getByRole('link', { name: 'Spells' });
    expect(link.getAttribute('href')).toBe('/en/library/spells');
    expect(link.className).toBe('pill');
  });

  it('should render a plain anchor without an address', () => {
    render(<ArkheLink data-testid='bare'>Bare</ArkheLink>);
    const anchor = screen.getByTestId('bare');
    expect(anchor.tagName).toBe('A');
    expect(anchor.hasAttribute('href')).toBe(false);
  });
});
