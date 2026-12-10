/**
 * @fileoverview Search box, filters and row count that hide the item rows they wrap.
 *
 * @module modules/labs-economy/presentation/items/ItemControls
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Select, TextInput, type SelectOption } from '@arkhe/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  countLabel,
  rowMatches,
} from '@/modules/labs-economy/domain/lib/items';
import styles from '../controls/controls.module.scss';

/**
 * One filter select.
 *
 * @property {string} field - Row data field it filters.
 * @property {string} label - Accessible name.
 * @property {string} empty - Label of the no-filter choice.
 * @property {SelectOption[]} items - Filter values.
 */
export interface ItemSelectSpec {
  field: string;
  label: string;
  empty: string;
  items: SelectOption[];
}

/**
 * Props of the item controls.
 *
 * @property {string} placeholder - Search box placeholder.
 * @property {string} searchLabel - Search box name.
 * @property {string} one - Singular row noun.
 * @property {string} many - Plural row noun.
 * @property {number} total - Row count before filtering.
 * @property {ItemSelectSpec[]} selects - Filter selects.
 * @property {ReactNode} children - Table it filters.
 */
export interface ItemControlsProps {
  placeholder: string;
  searchLabel: string;
  one: string;
  many: string;
  total: number;
  selects: ItemSelectSpec[];
  children: ReactNode;
}

/**
 * Renders the search and filter controls and hides the rows that fail them.
 *
 * @param {ItemControlsProps} props - Labels, filters and the table.
 * @returns {JSX.Element} Controls and table.
 */
export const ItemControls = ({
  placeholder,
  searchLabel,
  one,
  many,
  total,
  selects,
  children,
}: ItemControlsProps) => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [count, setCount] = useState(total);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rows = Array.from(
      (ref.current as HTMLDivElement).querySelectorAll<HTMLTableRowElement>(
        'tbody tr',
      ),
    );
    let n = 0;
    rows.forEach((tr) => {
      const ok = rowMatches({ ...tr.dataset }, query, filters);
      tr.hidden = !ok;
      if (ok) n++;
    });
    setCount(n);
  }, [query, filters]);
  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const el = hash
      ? (ref.current as HTMLDivElement).querySelector<HTMLElement>(
          `[id="${CSS.escape(hash)}"]`,
        )
      : null;
    el?.scrollIntoView({ block: 'center' });
    el?.classList.add('target');
  }, []);
  return (
    <div ref={ref}>
      <div className={styles.controls} role='search' aria-label='Filter items'>
        <span className={styles.search}>
          <TextInput
            type='search'
            name='q'
            placeholder={placeholder}
            aria-label={searchLabel}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </span>
        {selects.map((s) => (
          <Select
            key={s.field}
            name={s.field}
            label={s.label}
            labelHidden
            items={s.items}
            emptyLabel={s.empty}
            placeholder={s.empty}
            value={filters[s.field] ?? null}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, [s.field]: v ?? '' }))
            }
          />
        ))}
        <span className={styles.count}>{countLabel(count, one, many)}</span>
      </div>
      {children}
    </div>
  );
};
