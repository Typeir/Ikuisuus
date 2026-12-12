/**
 * @fileoverview TreesOvercastTables tests
 * @description Checks the named Overcast table, the written-Overcast rule table and the tier chart.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesOvercastTables
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  TreesNamedOvercasts,
  TreesTierChart,
  TreesWrittenRules,
} from '@/modules/labs-trees/presentation/components/spells/TreesOvercastTables';

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

describe('TreesNamedOvercasts', () => {
  it('renders each damage mode against its spell and tier', () => {
    const { container } = render(<TreesNamedOvercasts pace='3' written='2' />);
    const rows = cells(container);
    expect(rows).toHaveLength(9);
    expect(rows.find((r) => r[1] === 'Hollowing')?.slice(0, 7)).toEqual([
      'Excision',
      'Hollowing',
      '6',
      '3',
      '5',
      '29.7',
      '89.1',
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(9);
    expect(container.querySelector('thead')?.textContent).toContain(
      'grown by the fit',
    );
  });

  it('grows the spell cast with the peer when one is given', () => {
    const { container } = render(
      <TreesNamedOvercasts pace='3' written='2' peer='Peer:20:0:1' />,
    );
    const hollowing = cells(container).find((r) => r[1] === 'Hollowing');
    expect(hollowing?.[7]).toBe(
      String(Math.round(((29.7 * 64) / 42) * 10) / 10),
    );
    expect(container.querySelector('thead')?.textContent).toContain(
      'grown with the peer',
    );
  });
});

describe('TreesWrittenRules', () => {
  it('renders one row per raise variant with the written gain label', () => {
    const { container } = render(
      <TreesWrittenRules top='10' pace='3' written='2' label='as written' />,
    );
    const rows = cells(container);
    expect(rows).toHaveLength(12);
    expect(rows[0].slice(0, 4)).toEqual([
      '1 per level',
      'each cast',
      'level + 1',
      'as written',
    ]);
    expect(rows[0][4]).toMatch(/^\d+ of 963$/);
  });

  it('holds the written Overcasts against the growth of a peer', () => {
    const rule = (peer?: string): string[] =>
      cells(
        render(
          <TreesWrittenRules
            top='10'
            pace='3'
            written='2'
            label='as written'
            peer={peer}
          />,
        ).container,
      ).map((r) => r[4]);
    expect(rule('Peer:20:0:1')).not.toEqual(rule());
  });
});

describe('TreesTierChart', () => {
  it('draws the typical cast of each tier with and without the modes', () => {
    const { container } = render(
      <TreesTierChart
        top='10'
        names='spells only;with modes'
        written='2'
        yLabel='y title'
        xLabel='x title'
        ariaLabel='chart name'
      />,
    );
    const lines = container.querySelectorAll('polyline');
    expect(lines).toHaveLength(2);
    expect(lines[0].getAttribute('points')).not.toBe(
      lines[1].getAttribute('points'),
    );
    expect(container.querySelector('svg')?.textContent).toContain('with modes');
  });
});
