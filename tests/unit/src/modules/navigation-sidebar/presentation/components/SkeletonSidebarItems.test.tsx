/**
 * @fileoverview SkeletonSidebarItems Tests
 * @description Covers the placeholder row count, its cap and the bar styling.
 *
 * @module tests/unit/src/modules/navigation-sidebar/presentation/components/SkeletonSidebarItems.test
 */

import sk from '@/lib/components/skeleton/skeleton.module.scss';
import { SkeletonSidebarItems } from '@/modules/navigation-sidebar/presentation/components/SkeletonSidebarItems';
import styles from '@/modules/navigation-sidebar/presentation/components/sidebar.module.scss';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

/**
 * Collects the placeholder bar of every rendered row.
 *
 * @returns {HTMLElement[]} One bar element per row
 */
function getBars(): HTMLElement[] {
  return screen
    .getAllByRole('listitem')
    .map((row) => row.firstElementChild as HTMLElement);
}

describe('SkeletonSidebarItems', () => {
  it('renders five rows when no child count is given', () => {
    render(<SkeletonSidebarItems />);

    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('renders one row per expected child', () => {
    render(<SkeletonSidebarItems childCount={3} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('renders exactly twenty rows at the cap', () => {
    render(<SkeletonSidebarItems childCount={20} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(20);
  });

  it('caps a wide folder at twenty rows', () => {
    render(<SkeletonSidebarItems childCount={393} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(20);
  });

  it('renders an empty list for a folder with no children', () => {
    render(<SkeletonSidebarItems childCount={0} />);

    expect(screen.getByRole('list')).toBeEmptyDOMElement();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('indents every row like a leaf and fills it with one skeleton bar', () => {
    render(<SkeletonSidebarItems childCount={4} />);

    for (const row of screen.getAllByRole('listitem')) {
      expect(row).toHaveClass(styles.leaf);
      expect(row.children).toHaveLength(1);
      expect(row.firstElementChild).toHaveClass(sk.skeleton, sk.text);
    }
  });

  it('staggers bar widths between 40% and 79% and repeats the pattern', () => {
    render(<SkeletonSidebarItems childCount={20} />);

    const widths = getBars().map((bar) => bar.style.width);

    expect(widths.slice(0, 5)).toEqual(['40%', '57%', '74%', '51%', '68%']);
    for (const width of widths) {
      expect(parseInt(width, 10)).toBeGreaterThanOrEqual(40);
      expect(parseInt(width, 10)).toBeLessThan(80);
    }
    expect(new Set(widths).size).toBeGreaterThan(1);
  });

  it('removes the bottom margin so rows keep the leaf pitch', () => {
    render(<SkeletonSidebarItems childCount={2} />);

    for (const bar of getBars()) {
      expect(bar.style.marginBottom).toBe('0px');
    }
  });

  it('tints the bars with the primary color token', () => {
    render(<SkeletonSidebarItems />);

    const list = screen.getByRole('list');

    expect(list.style.getPropertyValue('--skeleton-matter')).toBe(
      'var(--color-primary)',
    );
    expect(list.style.getPropertyValue('--skeleton-rest-alpha')).toBe('45%');
  });

  it('renders no links or text while loading', () => {
    render(<SkeletonSidebarItems childCount={5} />);

    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.getByRole('list')).toHaveTextContent('');
  });
});
