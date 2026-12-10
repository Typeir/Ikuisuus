/**
 * @fileoverview SpellTable tests
 * @description Hashes every rendered cell of the default and drop tables and compares with the artifact.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/SpellTable
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash } from 'node:crypto';

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { readFixture } from '@tests/fixtures/labs-trees/harness';
import {
  DEFAULT_KNOBS,
  spellRows,
  type SpellKnobs,
} from '@/modules/labs-trees/domain/spells/model';
import { shownRows } from '@/modules/labs-trees/domain/spells/table';
import { SPELLS_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { SpellTable } from '@/modules/labs-trees/presentation/components/spells/SpellTable';
import spellStyles from '@/modules/labs-trees/presentation/components/spells/spells.module.scss';
import treesStyles from '@/modules/labs-trees/presentation/components/trees.module.scss';

const golden = readFixture<{ rowText: { sha: string; dropSha: string } }>(
  'spells-table.golden.json',
);
const norm = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha = (s: string): string => createHash('sha256').update(s).digest('hex');

const renderedCells = (st: SpellKnobs) => {
  const rows = shownRows(spellRows(PAGE_DATA.spells, st), st);
  const { container, unmount } = render(
    <SpellTable rows={rows} copy={SPELLS_COPY} />,
  );
  const out = [...container.querySelectorAll('tbody tr')].map((tr, i) => {
    const tds = [...tr.querySelectorAll('td')];
    return {
      slug: rows[i].spell.slug,
      cells: tds.map((td) => norm(td.textContent ?? '')),
      zero: tds.map((td, j) =>
        j >= 4 && j <= 7 && td.querySelector(`.${treesStyles.zero}`) ? 1 : 0,
      ),
      major: !!tr.querySelector(`.${spellStyles.major}`),
    };
  });
  unmount();
  return out;
};

describe('SpellTable', () => {
  it('renders every cell of the default table as the artifact does', () => {
    expect(sha(JSON.stringify(renderedCells({ ...DEFAULT_KNOBS })))).toBe(
      golden.rowText.sha,
    );
  });

  it('renders every cell of the drop table at high accuracy and uptime', () => {
    const st: SpellKnobs = {
      ...DEFAULT_KNOBS,
      place: 'drop',
      acc: 95,
      upt: 10,
      swings: 6,
    };
    expect(sha(JSON.stringify(renderedCells(st)))).toBe(golden.rowText.dropSha);
  });

  it('renders list doubts one per line', () => {
    const row = spellRows(PAGE_DATA.spells, DEFAULT_KNOBS)[0];
    const list_fit = [
      { list: 'Test-Arcane', why: 'test reason one' },
      { list: 'Test-Divine', why: 'test reason two' },
    ];
    const { container } = render(
      <SpellTable
        rows={[{ ...row, spell: { ...row.spell, list_fit } }]}
        copy={SPELLS_COPY}
      />,
    );
    const box = container.querySelector(`.${spellStyles.listFit}`);
    expect(box?.textContent).toBe(
      'Test-Arcane: test reason oneTest-Divine: test reason two',
    );
    expect(box?.querySelectorAll('br')).toHaveLength(1);
  });

  it('renders a value without a ratio and a reason without a comparison', () => {
    const row = spellRows(PAGE_DATA.spells, DEFAULT_KNOBS)[0];
    const { container } = render(
      <SpellTable
        rows={[
          {
            ...row,
            ev: 5,
            ratio: 0,
            spell: { ...row.spell, why: 'test reason', compared: '' },
          },
        ]}
        copy={SPELLS_COPY}
      />,
    );
    const cells = [...container.querySelectorAll('tbody td')];
    expect(cells.some((td) => norm(td.textContent ?? '') === '5')).toBe(true);
    expect(container.textContent).not.toContain('Compared with');
  });
});
