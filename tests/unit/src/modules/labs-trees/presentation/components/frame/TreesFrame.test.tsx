/**
 * @fileoverview TreesFrame tests
 * @description Compares the rail with the artifact rail and checks the body and footer.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/frame/TreesFrame
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { TreesFrame } from '@/modules/labs-trees/presentation/components/frame/TreesFrame';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: React.ComponentProps<'a'>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const railText = (html: string): string => html.replace(/<[^>]+>/g, '');

describe('TreesFrame', () => {
  it('matches the artifact rail and marks the current page', () => {
    const golden = readFixture<{ rail: string }>('ui/route-bard.json');
    const { container } = render(
      <TreesFrame page='bard'>
        <p>Body</p>
      </TreesFrame>,
    );
    const rail = container.querySelector('nav ol') as HTMLElement;
    expect(rail.textContent).toBe(railText(golden.rail));
    expect(
      screen.getByRole('link', { name: /^Bard/ }).getAttribute('aria-current'),
    ).toBe('page');
    expect(
      screen.getByRole('link', { name: /^Bard/ }).getAttribute('href'),
    ).toBe('/labs/trees/bard');
    expect(
      screen.getByRole('link', { name: 'Overview' }).getAttribute('href'),
    ).toBe('/labs/trees');
    expect(screen.getByText('Body')).toBeTruthy();
    expect(container.querySelector('footer')?.textContent).toMatch(
      /^Built from the Ikuisuus content repo/,
    );
  });

  it('marks the spells entry on the spell pages', () => {
    render(<TreesFrame page='spells' />);
    expect(
      screen
        .getByRole('link', { name: /^Spell tiers/ })
        .getAttribute('aria-current'),
    ).toBe('page');
    expect(
      screen
        .getByRole('link', { name: 'Overview' })
        .getAttribute('aria-current'),
    ).toBeNull();
  });
});
