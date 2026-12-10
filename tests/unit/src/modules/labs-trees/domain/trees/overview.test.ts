/**
 * @fileoverview overview tests
 * @description Compares the Overview and Aspects tables with the artifact.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/overview
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  aspectRows,
  overviewRows,
} from '@/modules/labs-trees/domain/trees/overview';

const pages = readFixture<{
  overview: { rows: string[][] };
  aspects: { rows: string[][]; pills: string[][] };
}>('trees-pages.golden.json');

describe('overviewRows', () => {
  it('matches every Overview table row, cell classes included', () => {
    expect(
      overviewRows(PAGE_DATA.vocations).map((r) => [
        r.name,
        String(r.trees),
        String(r.talents),
        r.pickLevels,
        r.own,
        r.ownFree,
        r.cross,
        String(r.stuck),
        r.loose,
        `,num,num,,num,num,num,num ${r.stuck ? 'zero' : ''},num`,
      ]),
    ).toEqual(pages.overview.rows);
  });

  it('links each row to its vocation page', () => {
    expect(overviewRows(PAGE_DATA.vocations).map((r) => r.slug)).not.toContain(
      'shaman',
    );
  });
});

describe('aspectRows', () => {
  it('matches every Aspects table row', () => {
    const rows = aspectRows(PAGE_DATA.vocations);
    expect(
      rows.map((r) => [r.name, r.groups.join(''), r.whys.join(''), ',,']),
    ).toEqual(pages.aspects.rows);
    expect(rows.map((r) => r.groups)).toEqual(pages.aspects.pills);
  });
});
