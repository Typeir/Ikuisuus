/**
 * @fileoverview Editable talent price list of a labs vocation page in the points model.
 *
 * @module modules/labs-trees/presentation/components/vocation/PriceList
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Button, Select } from '@arkhe/react';
import { useRef, useState } from 'react';

import { COST_OPTIONS, type PriceRow } from '../../../domain/trees/vocation';
import type { VocationCopy } from '../../copy/treesCopy';
import styles from './vocation.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';

/**
 * Cost options as select items.
 *
 * @constant COST_ITEMS
 * @type {{value: string, label: string}[]}
 */
const COST_ITEMS = COST_OPTIONS.map((o) => ({
  value: String(o.value),
  label: o.label,
}));

/**
 * Props of the price list.
 *
 * @property {PriceRow[]} rows - Rows in tree order.
 * @property {number} changed - Overrides that differ from the draft, across all vocations.
 * @property {() => string} copyText - Builds the change list text.
 * @property {(id: string, n: number) => void} onCost - Sets a talent cost.
 * @property {() => void} onReset - Drops every override.
 * @property {VocationCopy} copy - Interface text.
 */
export interface PriceListProps {
  rows: PriceRow[];
  changed: number;
  copyText: () => string;
  onCost: (id: string, n: number) => void;
  onReset: () => void;
  copy: VocationCopy;
}

/**
 * Renders the heading, the copy and reset buttons, the change text and the cost table.
 *
 * @param {PriceListProps} props - Rows, counts and actions.
 * @returns {React.ReactElement} Price list.
 */
export const PriceList = ({
  rows,
  changed,
  copyText,
  onCost,
  onReset,
  copy,
}: PriceListProps): React.ReactElement => {
  const [shown, setShown] = useState(false);
  const out = useRef<HTMLTextAreaElement>(null);
  const copyChanges = (): void => {
    const text = copyText();
    const el = out.current as HTMLTextAreaElement;
    el.value = text;
    el.select();
    setShown(true);
    navigator.clipboard?.writeText(text).catch(() => undefined);
  };
  return (
    <>
      <h2 id='prices'>{copy.prices}</h2>
      <p className={prose.small}>
        {copy.pricesNote} {changed ? changed + copy.changedTail : ''}
      </p>
      <div className={styles.buttons}>
        <Button disabled={!changed} onClick={copyChanges}>
          {copy.copyChanges}
        </Button>
        <Button disabled={!changed} onClick={onReset}>
          {copy.resetCosts}
        </Button>
      </div>
      <textarea className={styles.costOut} hidden={!shown} readOnly ref={out} />
      <Table>
        <thead>
          <tr>
            {copy.priceHeads.map((h, i) => (
              <th key={h} className={i === 1 ? NUM_CELL : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.spec}</td>
              <td className={NUM_CELL}>{r.level}</td>
              <td>{r.name}</td>
              <td>
                <Select
                  label={`${copy.costOf} ${r.name}`}
                  labelHidden
                  size='s'
                  items={COST_ITEMS}
                  value={String(r.cost)}
                  onValueChange={(n) => {
                    if (n) onCost(r.id, Number(n));
                  }}
                />
              </td>
              <td>
                {r.changed ? (
                  <>
                    <strong>{copy.yours}</strong> ({copy.draftWas} {r.draftCost}
                    )
                  </>
                ) : (
                  <>
                    <span className={prose.faint}>{copy.claudeSays}</span>{' '}
                    {r.why}
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
};
