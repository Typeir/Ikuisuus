/**
 * @fileoverview Every-item table whose rows are written as elements in the MDX.
 *
 * @module modules/labs-economy/presentation/items/ItemTable
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { STATUS_LABEL } from '@/modules/labs-economy/domain/lib/chart';
import { searchText, slugify } from '@/modules/labs-economy/domain/lib/items';
import { Fuzz } from '../charts/Fuzz';
import { Faint } from '@/modules/labs/presentation/prose/Prose';
import { How, PriceStatus } from '../blocks/Inline';
import { Money } from '../money/Money';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import styles from './items.module.scss';

/**
 * Props of one item row.
 *
 * @property {string} id - Row anchor.
 * @property {string} name - Item name.
 * @property {string} group - Corpus group.
 * @property {string} row - Kind of good.
 * @property {string} [sector] - Price sector.
 * @property {string} status - Status against the corpus.
 * @property {number} [corpus] - Corpus price in gp.
 * @property {number} [doc] - Doc price in gp.
 * @property {number} [price] - Atlas price in gp.
 * @property {[number, number]} [band] - Usual band in gp.
 * @property {number} [floor] - Cost to make in gp.
 * @property {string} [sub] - Note under the band name.
 * @property {string} [trade] - Trade that makes it.
 * @property {string} [rung] - Lowest rung that makes it.
 * @property {string} [makers] - Other makers.
 * @property {string} how - How the price is built.
 * @property {string} [note] - Note.
 */
export interface ItemRowProps {
  id: string;
  name: string;
  group: string;
  row: string;
  sector?: string;
  status: string;
  corpus?: number;
  doc?: number;
  price?: number;
  band?: [number, number];
  floor?: number;
  sub?: string;
  trade?: string;
  rung?: string;
  makers?: string;
  how: string;
  note?: string;
}

/**
 * Renders a price cell value or the dash for none.
 *
 * @param {number | undefined} gp - Price in gp.
 * @param {string} sector - Price sector.
 * @returns {JSX.Element} Price or dash.
 */
function priceOrDash(gp: number | undefined, sector: string) {
  return gp === undefined ? (
    <Faint>–</Faint>
  ) : (
    <Money gp={gp} sector={sector} />
  );
}

/**
 * Renders one row of the every-item table.
 *
 * @param {ItemRowProps} props - Item fields.
 * @returns {JSX.Element} Table row.
 */
export const ItemRow = ({ sector = 'mundane', ...it }: ItemRowProps) => (
  <tr
    id={it.id}
    data-row={it.row}
    data-status={it.status}
    data-sector={sector}
    data-text={searchText(it)}>
    <td>
      <b>{it.name}</b>
      <br />
      <span className={prose.small}>
        <Faint>{it.group}</Faint>
      </span>
    </td>
    <td className={NUM_CELL}>{priceOrDash(it.corpus, sector)}</td>
    <td className={NUM_CELL}>{priceOrDash(it.doc, sector)}</td>
    <td className={NUM_CELL}>
      <b>
        <Money gp={it.price} sector={sector} />
      </b>
      {it.band && (
        <>
          <br />
          <Fuzz
            lo={it.band[0]}
            hi={it.band[1]}
            floor={it.floor}
            sector={sector}
            name={it.name}
            sub={it.sub}
          />
        </>
      )}
    </td>
    <td>
      <PriceStatus kind={it.status}>{STATUS_LABEL[it.status]}</PriceStatus>
    </td>
    <td className={NUM_CELL}>
      {it.price
        ? (it.price / 0.2).toLocaleString('en-GB', { maximumFractionDigits: 1 })
        : ''}
    </td>
    <td className={prose.small}>
      {it.trade && (
        <Link href={`/labs/economy/trades/${slugify(it.trade)}`}>
          {it.trade}
        </Link>
      )}
      {it.rung && <Faint>, {it.rung.toLowerCase()}+</Faint>}
    </td>
    <td>
      <How>{it.how}</How>
      {it.note && (
        <>
          <br />
          <span className={prose.small}>
            <Faint>{it.note}</Faint>
          </span>
        </>
      )}
    </td>
  </tr>
);

/**
 * Props of the every-item table.
 *
 * @property {string[]} columns - Column headings.
 * @property {number[]} [numeric] - Indexes of right-aligned columns.
 * @property {ReactNode} children - Item rows.
 */
export interface ItemTableProps {
  columns: string[];
  numeric?: number[];
  children: ReactNode;
}

/**
 * Renders the every-item table.
 *
 * @param {ItemTableProps} props - Headings and rows.
 * @returns {JSX.Element} Table.
 */
export const ItemTable = ({
  columns,
  numeric = [],
  children,
}: ItemTableProps) => (
  <Table id='items' className={styles.items}>
    <thead>
      <tr>
        {columns.map((c, i) => (
          <th key={c} className={numeric.includes(i) ? NUM_CELL : undefined}>
            {c}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>{children}</tbody>
  </Table>
);
