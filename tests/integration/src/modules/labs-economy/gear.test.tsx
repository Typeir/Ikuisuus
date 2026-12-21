/**
 * @fileoverview Gear page tests
 * @description Compiles the crafting page and checks the bench reads its whole catalogue.
 *
 * @module tests/integration/src/modules/labs-economy/gear.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { compileLabPage } from '@/modules/labs/application/compileLabPage';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: React.ComponentProps<'a'>) => (
    <a href={`/en${href}`}>{children}</a>
  ),
}));

describe('crafting page', () => {
  it('renders the bench with every chassis, rung and purse', async () => {
    const page = await compileLabPage(['gear', 'crafting'], 'en');
    const doc = new DOMParser().parseFromString(
      renderToStaticMarkup(<>{page?.content}</>),
      'text/html',
    );
    const buttons = (label: string): number =>
      doc.querySelectorAll(`[aria-label="${label}"] button`).length;
    expect(page?.title).toBe('Crafting bench');
    expect(doc.querySelector('h3')?.textContent).toBe(
      'Mundane Hilted Binding weapon',
    );
    expect([
      buttons('Chassis'),
      buttons('Quality'),
      buttons('Kindled'),
    ]).toEqual([7, 10, 6]);
    expect(doc.body.textContent).toContain('smaller hoard, from level');
    expect(doc.querySelector('svg')).toBeTruthy();
  });
});
