/**
 * @fileoverview TreesTables tests
 * @description Compares the Overview and Aspects tables with the artifact rows.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/tables/TreesTables
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import {
  TreesAspectsTable,
  TreesOverviewTable,
  TreesPointsTable,
} from '@/modules/labs-trees/presentation/components/tables/TreesTables';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: React.ComponentProps<'a'>) => (
    <a href={href}>{children}</a>
  ),
}));

const pages = readFixture<{
  overview: { rows: string[][] };
  aspects: { rows: string[][] };
}>('trees-pages.golden.json');

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

describe('TreesOverviewTable', () => {
  it('matches every artifact row and marks stuck counts', () => {
    const { container } = render(<TreesOverviewTable />);
    expect(cells(container)).toEqual(
      pages.overview.rows.map((r) => r.slice(0, 9)),
    );
    expect(container.querySelector('tbody a')?.getAttribute('href')).toBe(
      '/labs/trees/bard',
    );
    expect(container.querySelectorAll('thead th')).toHaveLength(9);
  });
});

describe('TreesPointsTable', () => {
  it('renders one row per vocation with trees', () => {
    const { container } = render(<TreesPointsTable />);
    expect(cells(container).map((r) => r[0])).toEqual(
      pages.overview.rows.filter((r) => r[1] !== '0').map((r) => r[0]),
    );
  });
});

describe('TreesAspectsTable', () => {
  it('matches every artifact row', () => {
    const { container } = render(<TreesAspectsTable />);
    expect(cells(container)).toEqual(
      pages.aspects.rows.map((r) => r.slice(0, 3)),
    );
  });
});
