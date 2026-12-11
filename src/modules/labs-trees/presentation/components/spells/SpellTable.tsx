/**
 * @fileoverview Spell table of the spell-tier page, one row per shown spell.
 *
 * @module modules/labs-trees/presentation/components/spells/SpellTable
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Fragment } from 'react';

import { spellRowView } from '../../../domain/spells/display';
import type { SpellRow } from '../../../domain/spells/model';
import type { SpellsCopy } from '../../copy/treesCopy';
import treesStyles from '../trees.module.scss';
import styles from './spells.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';

/**
 * Props of the spell table.
 *
 * @property {SpellRow[]} rows - Shown rows in order.
 * @property {SpellsCopy} copy - Interface text.
 */
export interface SpellTableProps {
  rows: SpellRow[];
  copy: SpellsCopy;
}

/**
 * Renders one table row of a spell.
 *
 * @param {{x: SpellRow, copy: SpellsCopy}} props - Row and text.
 * @returns {React.ReactElement} Table row.
 */
const SpellTableRow = ({
  x,
  copy,
}: {
  x: SpellRow;
  copy: SpellsCopy;
}): React.ReactElement => {
  const v = spellRowView(x);
  const s = x.spell;
  const faint = prose.faint;
  const mark = (marked: boolean): string | undefined =>
    marked ? treesStyles.zero : undefined;
  return (
    <tr>
      <td>
        <strong>{s.name}</strong>
        <br />
        <span className={`${faint} ${styles.name}`}>{v.lists}</span>
      </td>
      <td className={NUM_CELL}>{s.level}</td>
      <td className={NUM_CELL}>
        {x.today ? (
          <>
            {x.today} <span className={faint}>t{x.todayT}</span>
          </>
        ) : (
          <span className={faint}>–</span>
        )}
      </td>
      <td className={NUM_CELL}>
        {s.read}
        {v.lowConf ? (
          <>
            {' '}
            <span className={faint}>{copy.low}</span>
          </>
        ) : null}
      </td>
      <td className={NUM_CELL}>
        {v.ev ? (
          <>
            {v.ev}
            {v.ratio ? (
              <>
                <br />
                <span className={v.ratio.marked ? treesStyles.zero : faint}>
                  {v.ratio.text}
                </span>
              </>
            ) : null}
          </>
        ) : (
          <span className={faint}>–</span>
        )}
      </td>
      <td className={NUM_CELL}>
        <span
          className={
            x.delta == null || x.delta === 0 ? faint : mark(v.move.marked)
          }>
          {v.move.text}
        </span>
      </td>
      <td className={NUM_CELL}>
        <strong>{x.placedT}</strong>
        {x.dropped ? (
          <>
            <br />
            <span className={treesStyles.zero}>{copy.dropped}</span>
          </>
        ) : null}
      </td>
      <td className={NUM_CELL}>
        {x.casts}
        {x.capped ? <span className={treesStyles.zero}>*</span> : null}
      </td>
      <td className={styles.why}>
        {s.why}
        {v.compared ? (
          <>
            {' '}
            <span className={faint}>{v.compared}</span>
          </>
        ) : null}{' '}
        {v.sustained ? <div className={faint}>{v.sustained}</div> : null}{' '}
        <div className={faint}>{v.roleLine}</div>{' '}
        {v.side ? (
          <div>
            <span
              className={
                v.side.major
                  ? `${treesStyles.pill} ${styles.major}`
                  : treesStyles.pill
              }>
              {v.side.label}
            </span>
            {v.side.change ? (
              <>
                {' '}
                <strong className={styles.change}>{v.side.change}</strong>
              </>
            ) : null}{' '}
            <span className={faint}>{v.side.note}</span>
          </div>
        ) : null}{' '}
        {v.listFit.length ? (
          <div className={styles.listFit}>
            {v.listFit.map((line, i) => (
              <Fragment key={i}>
                {i ? <br /> : null}
                {line}
              </Fragment>
            ))}
          </div>
        ) : null}
      </td>
      <td className={styles.migration}>
        {v.tags.map((t, i) => (
          <span key={i} className={treesStyles.pill}>
            {t}
          </span>
        ))}
        {v.mnotes ? <div className={faint}>{v.mnotes}</div> : null}
      </td>
    </tr>
  );
};

/**
 * Renders the spell table head and rows.
 *
 * @param {SpellTableProps} props - Rows and text.
 * @returns {React.ReactElement} Table.
 */
export const SpellTable = ({
  rows,
  copy,
}: SpellTableProps): React.ReactElement => (
  <Table>
    <thead>
      <tr>
        {copy.heads.map((h, i) => (
          <th key={i} className={i >= 1 && i <= 7 ? NUM_CELL : undefined}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((x) => (
        <SpellTableRow key={x.spell.slug} x={x} copy={copy} />
      ))}
    </tbody>
  </Table>
);
