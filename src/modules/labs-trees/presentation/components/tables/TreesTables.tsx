/**
 * @fileoverview Overview, Aspects and points tables of the labs trees pages, counted from the corpus.
 *
 * @module modules/labs-trees/presentation/components/tables/TreesTables
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { Fragment } from 'react';

import { Link } from '@/i18n/navigation';
import { aspectRows, overviewRows } from '../../../domain/trees/overview';
import { draftCostTable } from '../../../domain/trees/points';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { loadTreesCopy } from '../../../infrastructure/treesCopySource';
import { treesHref } from '../../treesHref';
import styles from '../trees.module.scss';
import { PointsTableView } from './PointsTableView';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';

/**
 * Overview table headings, true for a number column.
 *
 * @constant OVERVIEW_HEADS
 * @type {ReadonlyArray<readonly [string, boolean]>}
 */
const OVERVIEW_HEADS: ReadonlyArray<readonly [string, boolean]> = [
  ['Vocation', false],
  ['Trees', true],
  ['Talents', true],
  ['Pick levels', false],
  ['One tree', true],
  ['One tree + free', true],
  ['Any tree', true],
  ['Trees short of picks', true],
  ['Loose capstones', true],
];

/**
 * Renders one row per vocation with trees and its build counts.
 *
 * @returns {React.ReactElement} Overview table.
 */
export const TreesOverviewTable = (): React.ReactElement => (
  <Table>
    <thead>
      <tr>
        {OVERVIEW_HEADS.map(([h, num], i) => (
          <th key={i} className={num ? NUM_CELL : undefined}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {overviewRows(loadTreesCorpus().vocations).map((r) => (
        <tr key={r.slug}>
          <td>
            <Link href={treesHref(r.slug)}>{r.name}</Link>
          </td>
          <td className={NUM_CELL}>{r.trees}</td>
          <td className={NUM_CELL}>{r.talents}</td>
          <td className={styles.nowrap}>{r.pickLevels}</td>
          <td className={NUM_CELL}>{r.own}</td>
          <td className={NUM_CELL}>{r.ownFree}</td>
          <td className={NUM_CELL}>{r.cross}</td>
          <td className={`${NUM_CELL} ${r.stuck ? styles.zero : ''}`}>
            {r.stuck}
          </td>
          <td className={NUM_CELL}>{r.loose}</td>
        </tr>
      ))}
    </tbody>
  </Table>
);

/**
 * Renders one row per vocation with aspect candidates and their evidence.
 *
 * @returns {React.ReactElement} Aspects table.
 */
export const TreesAspectsTable = (): React.ReactElement => (
  <Table>
    <thead>
      <tr>
        <th>Vocation</th>
        <th>Candidate</th>
        <th>Evidence</th>
      </tr>
    </thead>
    <tbody>
      {aspectRows(loadTreesCorpus().vocations).map((r) => (
        <tr key={r.slug}>
          <td>
            <Link href={treesHref(r.slug)}>{r.name}</Link>
          </td>
          <td>
            {r.groups.map((g, i) => (
              <span key={i} className={styles.pill}>
                {g}
              </span>
            ))}
          </td>
          <td>
            {r.whys.map((w, i) => (
              <Fragment key={i}>
                {i ? <br /> : null}
                {w}
              </Fragment>
            ))}
          </td>
        </tr>
      ))}
    </tbody>
  </Table>
);

/**
 * Renders the budget switch and points table from the corpus.
 *
 * @returns {React.ReactElement} Points table.
 */
export const TreesPointsTable = (): React.ReactElement => {
  const { vocations } = loadTreesCorpus();
  return (
    <PointsTableView
      vocations={vocations}
      draft={draftCostTable(vocations)}
      copy={loadTreesCopy().points}
    />
  );
};
