/**
 * @fileoverview TalentTree tests
 * @description Checks a rendered tree against its view model and the take action.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/vocation/TalentTree
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  PAGE_DATA,
  VOCATIONS_BY_SLUG,
} from '@tests/fixtures/labs-trees/corpus';
import {
  costLookup,
  draftCostTable,
} from '@/modules/labs-trees/domain/trees/points';
import { initialTreesState } from '@/modules/labs-trees/domain/trees/state';
import { treeSections } from '@/modules/labs-trees/domain/trees/treeView';
import {
  tooltipView,
  type TooltipView,
} from '@/modules/labs-trees/domain/trees/vocation';
import type { TreesState } from '@/modules/labs-trees/domain/types';
import { VOCATION_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { TalentTree } from '@/modules/labs-trees/presentation/components/vocation/TalentTree';

const draft = draftCostTable(PAGE_DATA.vocations);

const sectionsOf = (slug: string, state: TreesState) => {
  const v = VOCATIONS_BY_SLUG[slug];
  const cost = costLookup(draft, state.costs);
  return {
    sections: treeSections(v, state, cost, new Map()),
    tip: (id: string) =>
      tooltipView(v, id, state.pricing, draft, state.costs, cost),
  };
};

describe('TalentTree', () => {
  it('renders heads, lines and nodes, and takes only open nodes', async () => {
    const { sections, tip } = sectionsOf('bard', initialTreesState());
    const onTake = vi.fn();
    const s = sections[0];
    const { container } = render(
      <TalentTree
        section={s}
        tooltip={tip}
        onTake={onTake}
        copy={VOCATION_COPY}
      />,
    );
    expect(container.querySelector('h3')?.textContent).toBe(s.name);
    expect(container.querySelectorAll('[data-id]')).toHaveLength(
      s.nodes.length,
    );
    expect(container.querySelectorAll('path')).toHaveLength(s.edges.length);
    const open = s.nodes.find((n) => n.state.cls === 'open');
    const wait = s.nodes.find((n) => n.state.cls === 'wait');
    await userEvent.click(screen.getByText(wait?.name as string));
    expect(onTake).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText(open?.name as string));
    expect(onTake).toHaveBeenCalledWith(open?.id);
  });

  it('shows cost badges, granted features and a marked short path in the points model', () => {
    const state: TreesState = {
      ...initialTreesState(),
      pricing: 'points',
      budget: 'median',
    };
    const druid = sectionsOf('druid', state);
    const withAutos = druid.sections.find((s) => s.autos.length);
    const { container } = render(
      <TalentTree
        section={withAutos ?? druid.sections[0]}
        tooltip={druid.tip}
        onTake={() => undefined}
        copy={VOCATION_COPY}
      />,
    );
    expect(
      container.querySelectorAll(
        '[title="feature"], [title="ribbon"], [title="heavy"]',
      ).length,
    ).toBeGreaterThan(0);
    if (withAutos)
      expect(container.textContent).toContain(VOCATION_COPY.granted);
    const short = PAGE_DATA.vocations
      .flatMap((v) => sectionsOf(v.slug, state).sections)
      .find((s) => s.meta.short);
    const shortTree = render(
      <TalentTree
        section={short ?? druid.sections[0]}
        tooltip={() => null}
        onTake={() => undefined}
        copy={VOCATION_COPY}
      />,
    );
    expect(shortTree.container.querySelector('header')?.textContent).toContain(
      short?.meta.text,
    );
  });

  it('shows the tooltip of a node on hover', async () => {
    const user = userEvent.setup();
    const state: TreesState = { ...initialTreesState(), pricing: 'points' };
    const { sections, tip } = sectionsOf('bard', state);
    const node = sections[0].nodes[0];
    const view = tip(node.id);
    render(
      <TalentTree
        section={sections[0]}
        tooltip={tip}
        onTake={() => undefined}
        copy={VOCATION_COPY}
      />,
    );
    await user.hover(screen.getByText(node.name));
    const box = await screen.findByText(
      view?.costLine as string,
      { exact: false },
      { timeout: 3000 },
    );
    expect(box.textContent).toContain(view?.detail);
    expect(box.querySelector('q')?.textContent).toBe(view?.quote);
  });

  it('shows a tooltip without cost line or quote, and none for a node without one', async () => {
    const user = userEvent.setup();
    const { sections } = sectionsOf('bard', initialTreesState());
    const [bare, silent] = sections[0].nodes;
    const tip = (id: string): TooltipView | null =>
      id === bare.id
        ? {
            name: 'Test-Talent',
            detail: 'test detail',
            costLine: null,
            quote: null,
          }
        : null;
    render(
      <TalentTree
        section={sections[0]}
        tooltip={tip}
        onTake={() => undefined}
        copy={VOCATION_COPY}
      />,
    );
    await user.hover(screen.getByText(bare.name));
    const box = await screen.findByText(
      'test detail',
      { exact: false },
      { timeout: 3000 },
    );
    expect(box.textContent).toBe('Test-Talenttest detail');
    expect(box.querySelector('br')).toBeNull();
    await user.unhover(screen.getByText(bare.name));
    await user.hover(screen.getByText(silent.name));
    await waitFor(
      () =>
        expect(
          screen.getAllByRole('tooltip').map((t) => t.textContent),
        ).toEqual(['']),
      {
        timeout: 3000,
      },
    );
  });
});
