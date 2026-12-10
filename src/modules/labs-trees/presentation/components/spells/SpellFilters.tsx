/**
 * @fileoverview Row filter, list, role and sort selects, name search and shown count of the spell table.
 *
 * @module modules/labs-trees/presentation/components/spells/SpellFilters
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Button, Select, TextInput } from '@arkhe/react';
import { useEffect, useRef } from 'react';

import type { SpellKnobs, SpellShow } from '../../../domain/spells/model';
import { TAGS } from '../../../domain/spells/table';
import type { SpellsCopy } from '../../copy/treesCopy';
import { Segment } from '../controls/Segment';
import styles from './spells.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';

/**
 * Wait before a search runs, as the artifact sets it.
 *
 * @constant SEARCH_DELAY_MS
 * @type {number}
 */
export const SEARCH_DELAY_MS = 200;

/**
 * Props of the spell filters.
 *
 * @property {SpellKnobs} knobs - Current knobs.
 * @property {readonly string[]} lists - Every list name.
 * @property {readonly string[]} roles - Every role name.
 * @property {number} shown - Shown row count.
 * @property {(value: SpellShow) => void} onShow - Sets the row filter.
 * @property {(key: 'list' | 'role' | 'sort', value: string) => void} onSelect - Sets a select filter, empty for none.
 * @property {(q: string) => void} onQuery - Sets the name search.
 * @property {(tag: string) => void} onTag - Toggles the migration tag.
 * @property {SpellsCopy} copy - Interface text.
 */
export interface SpellFiltersProps {
  knobs: SpellKnobs;
  lists: readonly string[];
  roles: readonly string[];
  shown: number;
  onShow: (value: SpellShow) => void;
  onSelect: (key: 'list' | 'role' | 'sort', value: string) => void;
  onQuery: (q: string) => void;
  onTag: (tag: string) => void;
  copy: SpellsCopy;
}

/**
 * Renders the filter row above the spell table.
 *
 * @param {SpellFiltersProps} props - Knobs, options, count, actions and text.
 * @returns {React.ReactElement} Filter row.
 */
export const SpellFilters = ({
  knobs,
  lists,
  roles,
  shown,
  onShow,
  onSelect,
  onQuery,
  onTag,
  copy,
}: SpellFiltersProps): React.ReactElement => {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const select = (
    key: 'list' | 'role' | 'sort',
    label: string,
    empty: string,
    items: readonly (readonly [string, string])[],
    value: string,
  ) => (
    <Select
      label={label}
      labelHidden
      size='s'
      emptyLabel={empty}
      items={items.map(([v, l]) => ({ value: v, label: l }))}
      value={value || null}
      onValueChange={(v) => onSelect(key, v ?? '')}
    />
  );
  return (
    <div className={styles.filters}>
      <Segment
        name={copy.show}
        label={copy.show}
        choices={copy.shows}
        value={knobs.show}
        onChange={onShow}
      />
      {select(
        'list',
        copy.listLabel,
        copy.everyList,
        lists.map((l) => [l, l]),
        knobs.list,
      )}
      {select(
        'role',
        copy.roleLabel,
        copy.everyRole,
        roles.map((r) => [r, r]),
        knobs.role,
      )}
      {select(
        'sort',
        copy.sortLabel,
        copy.byLevel,
        copy.sorts,
        knobs.sort === 'level' ? '' : knobs.sort,
      )}
      <TextInput
        type='search'
        placeholder={copy.find}
        aria-label={copy.find}
        defaultValue={knobs.q}
        onChange={(e) => {
          const v = e.currentTarget.value;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onQuery(v), SEARCH_DELAY_MS);
        }}
      />
      <span className={prose.faint}>
        {shown} {copy.shown}
        {knobs.tag ? (
          <>
            {' '}
            {copy.with} &quot;{TAGS[knobs.tag]}&quot;{' '}
            <Button onClick={() => onTag(knobs.tag)}>{copy.clear}</Button>
          </>
        ) : null}
      </span>
    </div>
  );
};
