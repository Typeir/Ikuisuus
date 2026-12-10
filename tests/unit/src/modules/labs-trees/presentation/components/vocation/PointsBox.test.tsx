/**
 * @fileoverview PointsBox tests
 * @description Checks the points box cards and the nerfed flag against the domain numbers.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/vocation/PointsBox
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  budgetOf,
  costLookup,
  draftCostTable,
} from '@/modules/labs-trees/domain/trees/points';
import { pointsBox } from '@/modules/labs-trees/domain/trees/vocation';
import type { BudgetMode } from '@/modules/labs-trees/domain/types';
import { VOCATION_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { PointsBox } from '@/modules/labs-trees/presentation/components/vocation/PointsBox';

const draft = draftCostTable(PAGE_DATA.vocations);
const cost = costLookup(draft, {});
const withTrees = PAGE_DATA.vocations.filter((v) => v.specs.length);

const boxesOf = (mode: BudgetMode) =>
  withTrees.map((v) =>
    pointsBox(v, budgetOf(v, mode, cost), mode, cost, new Map()),
  );

describe('PointsBox', () => {
  it('renders the budget, own-path and build cards', () => {
    const box = boxesOf('max')[0];
    const { container } = render(<PointsBox box={box} copy={VOCATION_COPY} />);
    const text = container.textContent ?? '';
    expect(text).toContain(
      VOCATION_COPY.pointsNote + VOCATION_COPY.budgetWhy.max + '.',
    );
    expect(text).toContain(`${VOCATION_COPY.total}${box.total}`);
    expect(container.querySelectorAll('dt')).toHaveLength(
      box.levels.length + 1 + 1 + VOCATION_COPY.tiers.length,
    );
    for (const f of box.fits) expect(text).toContain(`${f.name}: ${f.label}`);
    expect(text).toContain(`${VOCATION_COPY.anyTree}${box.anyTree}`);
  });

  it('marks short trees and shows the nerfed flag only when one is short', () => {
    const boxes = boxesOf('median');
    const nerfed = boxes.find((b) => b.nerfed.length);
    const clean = [...boxes, ...boxesOf('max')].find((b) => !b.nerfed.length);
    if (!nerfed || !clean)
      throw new Error('fixture lacks a nerfed or a clean box');
    const flagged = render(<PointsBox box={nerfed} copy={VOCATION_COPY} />);
    expect(flagged.container.textContent).toContain(
      `${VOCATION_COPY.nerfed} ${nerfed.nerfed.join(', ')}${VOCATION_COPY.nerfedTail}`,
    );
    expect(flagged.container.querySelectorAll('span').length).toBeGreaterThan(
      0,
    );
    const plain = render(<PointsBox box={clean} copy={VOCATION_COPY} />);
    expect(plain.container.textContent).not.toContain(VOCATION_COPY.nerfed);
  });
});
