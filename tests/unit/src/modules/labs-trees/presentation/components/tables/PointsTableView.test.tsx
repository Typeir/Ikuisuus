/**
 * @fileoverview PointsTableView tests
 * @description Compares the points table under both budgets with the artifact Findings text.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/tables/PointsTableView
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { draftCostTable } from '@/modules/labs-trees/domain/trees/points';
import { POINTS_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { resetTreesStore } from '@/modules/labs-trees/presentation/state/treesStore';
import { PointsTableView } from '@/modules/labs-trees/presentation/components/tables/PointsTableView';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: React.ComponentProps<'a'>) => (
    <a href={href}>{children}</a>
  ),
}));

const squash = (s: string): string => s.replace(/\s+/g, '');
const draft = draftCostTable(PAGE_DATA.vocations);

describe('PointsTableView', () => {
  beforeEach(() => {
    resetTreesStore();
  });

  it('matches the artifact table under both budgets', async () => {
    const max = readFixture<{ text: string }>('ui/route-findings.json');
    const median = readFixture<{ text: string }>(
      'ui/route-findings-median.json',
    );
    const { container } = render(
      <PointsTableView
        vocations={PAGE_DATA.vocations}
        draft={draft}
        copy={POINTS_COPY}
      />,
    );
    const table = () => squash(container.textContent ?? '');
    expect(squash(max.text)).toContain(table());
    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      `/labs/trees/${PAGE_DATA.vocations[0].slug}`,
    );
    await userEvent.click(
      screen.getByRole('button', { name: POINTS_COPY.budgets[0][1] }),
    );
    expect(squash(median.text)).toContain(table());
    expect(
      container.querySelectorAll('tbody tr span span').length,
    ).toBeGreaterThan(0);
  });
});
