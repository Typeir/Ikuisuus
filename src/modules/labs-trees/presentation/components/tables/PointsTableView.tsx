/**
 * @fileoverview Budget switch and points table of the labs trees Findings page.
 *
 * @module modules/labs-trees/presentation/components/tables/PointsTableView
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { useMemo } from 'react';

import { Link } from '@/i18n/navigation';
import { pointsTableRows } from '../../../domain/trees/findings';
import { costLookup } from '../../../domain/trees/points';
import { setBudget } from '../../../domain/trees/state';
import type { BudgetMode, DraftCost, Vocation } from '../../../domain/types';
import type { PointsCopy } from '../../copy/treesCopy';
import { BUILD_CACHE, useTreesStore } from '../../state/treesStore';
import { treesHref } from '../../treesHref';
import { Segment } from '../controls/Segment';
import styles from '../trees.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';

/**
 * Props of the points table.
 *
 * @property {readonly Vocation[]} vocations - Vocations in page order.
 * @property {Readonly<Record<string, DraftCost>>} draft - Draft cost table.
 * @property {PointsCopy} copy - Interface text.
 */
export interface PointsTableViewProps {
  vocations: readonly Vocation[];
  draft: Readonly<Record<string, DraftCost>>;
  copy: PointsCopy;
}

/**
 * Renders the budget switch and one row per vocation with trees.
 *
 * @param {PointsTableViewProps} props - Vocations, draft costs and text.
 * @returns {React.ReactElement} Switch and table.
 */
export const PointsTableView = ({
  vocations,
  draft,
  copy,
}: PointsTableViewProps): React.ReactElement => {
  const [store, update] = useTreesStore();
  const s = store.trees;
  const cost = useMemo(() => costLookup(draft, s.costs), [draft, s.costs]);
  const rows = pointsTableRows(vocations, s.budget, cost, BUILD_CACHE);
  return (
    <>
      <Segment
        name={copy.budget}
        label={copy.budget}
        choices={copy.budgets}
        value={s.budget}
        onChange={(b) =>
          update((x) => ({
            ...x,
            trees: setBudget(x.trees, b as BudgetMode, false),
          }))
        }
      />
      <Table>
        <thead>
          <tr>
            {copy.heads.map((h, i) => (
              <th key={h} className={i > 2 ? NUM_CELL : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug}>
              <td>
                <Link href={treesHref(r.slug)}>{r.name}</Link>
              </td>
              <td className={styles.nowrap}>{r.budgetLabel}</td>
              <td>
                {r.short.length ? (
                  r.short.map((x, i) => (
                    <span key={x.name}>
                      {i ? ', ' : ''}
                      <span className={styles.zero}>{x.name}</span> ({x.short}{' '}
                      at {x.at})
                    </span>
                  ))
                ) : (
                  <span className={prose.faint}>{copy.none}</span>
                )}
              </td>
              <td className={NUM_CELL}>{r.heavy}</td>
              <td className={NUM_CELL}>{r.own}</td>
              <td className={NUM_CELL}>{r.anyTree}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
};
