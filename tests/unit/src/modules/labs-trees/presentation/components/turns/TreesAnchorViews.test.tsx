/**
 * @fileoverview TreesAnchorViews tests
 * @description Checks the anchor views against the reference Assault and the check values of the brief.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/turns/TreesAnchorViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  reference,
  referenceBuilds,
} from '@/modules/labs-trees/domain/turns/anchor';
import { parseBuild } from '@/modules/labs-trees/domain/turns/catalogue';
import { peerHp, turnAt } from '@/modules/labs-trees/domain/turns/turn';
import {
  referenceAt,
  spellRows,
  TreesAnchorRefs,
  TreesAnchorSpells,
  TreesAnchorTable,
  TreesAnchorWaste,
  TreesMixedTurns,
} from '@/modules/labs-trees/presentation/components/turns/TreesAnchorViews';

const OPEN = { p: 0.65, dr: 0, rule: 'steps' as const };

/**
 * Returns the body cells of a rendered table.
 *
 * @param {HTMLElement} container - Rendered container.
 * @returns {(string | null)[][]} Cell texts by row.
 */
function cells(container: HTMLElement): (string | null)[][] {
  return [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent),
  );
}

describe('referenceAt', () => {
  it('is the median Assault of the reference builds', () => {
    expect(referenceAt({ p: '0.65' }, 13)).toBe(
      reference(referenceBuilds(), 13, OPEN),
    );
    expect(referenceAt({ p: '0.65' }, 13)).toBeCloseTo(27.2875, 10);
  });
});

describe('TreesAnchorTable', () => {
  it('sets each ratio beside the peer', () => {
    const { container } = render(
      <TreesAnchorTable levels='7,13' ratios='1,1.5' p='0.65' />,
    );
    const a = referenceAt({ p: '0.65' }, 13);
    expect(cells(container)[1]).toEqual([
      '13',
      '64',
      '27.3',
      '27.3',
      (a / 64).toFixed(2),
      '40.9',
      ((1.5 * a) / 64).toFixed(2),
      (64 / a).toFixed(2),
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(8);
  });
});

describe('TreesAnchorRefs', () => {
  it('lists each reference build and the median', () => {
    const { container } = render(<TreesAnchorRefs levels='7' p='0.65' />);
    const [row] = cells(container);
    expect(row).toHaveLength(10);
    expect(row[1]).toBe('12.4');
    expect(row[9]).toBe('12.4');
    expect(container.querySelector('thead')?.textContent).toContain('Median');
  });
});

describe('spellRows', () => {
  it('reads each spell as written at the port level and as ported at its tier level', () => {
    const rows = spellRows({ p: '0.65', ratio: '1.5' });
    expect(rows).toHaveLength(10);
    expect(
      rows.slice(0, 4).map((r) => [r.read, r.level, r.pool, r.state]),
    ).toEqual([
      ['port', 5, '8d6', 'written'],
      ['tier', 4, '6d6', 'ruled'],
      ['port', 9, '8d8', 'written'],
      ['tier', 7, '5d8', 'ruled'],
    ]);
    expect(rows.slice(4).filter((r) => r.read === 'tier')).toSatisfy(
      (rest: { state: string }[]) => rest.every((r) => r.state === 'draft'),
    );
  });

  it('gives the check values of Pyroblast and Hellfire Orb as written', () => {
    const rows = spellRows({ p: '0.65', ratio: '1.5' });
    const pyro = rows[0];
    const hell = rows.find(
      (r) => r.name === 'Hellfire Orb' && r.read === 'port',
    );
    expect(Math.round(pyro.written)).toBe(23);
    expect(pyro.written / pyro.assault).toBeCloseTo(2.22, 2);
    expect(Math.round(hell?.written ?? 0)).toBe(58);
    expect(hell?.cut).toBeCloseTo(70 * 0.27 * 0.825, 10);
    expect((hell?.cut ?? 0) / (hell?.assault ?? 1)).toBeCloseTo(0.57, 2);
  });

  it('puts every ported spell between 1.2 and 1.8 Assaults a target', () => {
    const ported = spellRows({ p: '0.65', ratio: '1.5' }).filter(
      (r) => r.read === 'tier',
    );
    expect(
      ported.map((r) => Number((r.written / r.assault).toFixed(2))),
    ).toEqual([1.78, 1.5, 1.5, 1.48, 1.27]);
  });

  it('reads the old cut from the written dice on both rows of a spell', () => {
    const rows = spellRows({ p: '0.65', ratio: '1.5' });
    expect(rows[1].cut).toBe(rows[0].cut);
    expect(rows[1].written).toBeLessThan(rows[0].written);
  });

  it('keeps the die size in the anchored dice', () => {
    for (const r of spellRows({ p: '0.65', ratio: '1.5' }))
      expect(r.dice).toMatch(r.name.match(/Cone|Mind/) ? /d8$/ : /d6$/);
  });
});

describe('TreesAnchorSpells', () => {
  it('renders two rows per worked spell', () => {
    const { container } = render(<TreesAnchorSpells p='0.65' ratio='1.5' />);
    const rows = cells(container);
    expect(rows).toHaveLength(10);
    expect(rows[1].slice(0, 8)).toEqual([
      'Pyroblast',
      'tier',
      '4',
      '6d6',
      'ruled',
      '17.3',
      '9.8',
      '1.78',
    ]);
    expect(container.querySelector('thead')?.textContent).toContain('State');
    expect(container.querySelector('thead')?.textContent).toContain(
      'Dice at r 1.5',
    );
  });
});

describe('TreesAnchorWaste', () => {
  it('sets the waste and the fodder dropped at each ratio', () => {
    const { container } = render(
      <TreesAnchorWaste
        levels='13'
        ratios='1.5'
        p='0.65'
        below='8'
        members='4'
      />,
    );
    const cast = 1.5 * referenceAt({ p: '0.65' }, 13);
    expect(cells(container)[0]).toEqual([
      '13',
      '64',
      String(peerHp(5)),
      '0',
      String(Math.round((cast - peerHp(5)) * 10) / 10),
      '4',
    ]);
  });
});

describe('TreesMixedTurns', () => {
  it('adds the cast to the swings each reading allows', () => {
    const { container } = render(
      <TreesMixedTurns
        levels='24'
        ratio='1.5'
        p='0.65'
        gish='Sword and shield|track=half'
        half='Half caster'
      />,
    );
    const cast = 1.5 * referenceAt({ p: '0.65' }, 24);
    const g = turnAt(parseBuild('Sword and shield|track=half'), 24, OPEN);
    const h = turnAt(parseBuild('Half caster'), 24, OPEN);
    const second = turnAt(parseBuild('Half caster|flatCap=1'), 24, OPEN);
    expect(cells(container)[0]).toEqual([
      '24',
      '97',
      String(Math.round(cast * 10) / 10),
      (cast / 97).toFixed(2),
      ((cast + g.turn - g.assault) / 97).toFixed(2),
      (h.turn / 97).toFixed(2),
      ((cast + h.turn) / 97).toFixed(2),
      ((h.turn + second.assault) / 97).toFixed(2),
      '1.00',
    ]);
  });
});
