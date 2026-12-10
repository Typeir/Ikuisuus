/**
 * @fileoverview Item filter whose selects and options are written as child elements in the MDX.
 *
 * @module modules/labs-economy/presentation/items/ItemFilter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { Children, isValidElement, type ReactNode } from 'react';
import { marks } from '../charts/markers';
import { ItemControls } from './ItemControls';
import { ItemRow, ItemTable, type ItemTableProps } from './ItemTable';

/**
 * Props of one filter option.
 *
 * @property {string} [value] - Filter value, none for the no-filter choice.
 * @property {ReactNode} children - Label.
 */
export interface ItemOptionProps {
  value?: string;
  children: ReactNode;
}

/**
 * Carries one filter option.
 *
 * @param {ItemOptionProps} _props - Value and label.
 * @returns {null} Nothing.
 */
export const ItemOption = (_props: ItemOptionProps) => null;

/**
 * Props of one filter select.
 *
 * @property {string} field - Row data field it filters.
 * @property {string} label - Accessible name.
 * @property {ReactNode} children - Options.
 */
export interface ItemSelectProps {
  field: string;
  label: string;
  children: ReactNode;
}

/**
 * Carries one filter select.
 *
 * @param {ItemSelectProps} _props - Field, name and options.
 * @returns {null} Nothing.
 */
export const ItemSelect = (_props: ItemSelectProps) => null;

/**
 * Props of the item filter.
 *
 * @property {string} placeholder - Search box placeholder.
 * @property {string} searchLabel - Search box name.
 * @property {string} one - Singular row noun.
 * @property {string} many - Plural row noun.
 * @property {ReactNode} children - Selects and the item table.
 */
export interface ItemFilterProps {
  placeholder: string;
  searchLabel: string;
  one: string;
  many: string;
  children: ReactNode;
}

/**
 * Renders the search and filter controls over the item table.
 *
 * @param {ItemFilterProps} props - Labels, selects and table.
 * @returns {JSX.Element} Filtered table.
 */
export const ItemFilter = ({ children, ...labels }: ItemFilterProps) => {
  const selects = marks(children, ItemSelect).map((s) => {
    const options = marks(s.children, ItemOption);
    return {
      field: s.field,
      label: s.label,
      empty: String(options.find((o) => o.value === undefined)?.children ?? ''),
      items: options
        .filter((o) => o.value !== undefined)
        .map((o) => ({ value: o.value as string, label: String(o.children) })),
    };
  });
  const tables = marks<ItemTableProps>(children, ItemTable);
  const total = tables.reduce(
    (n, t) => n + marks(t.children, ItemRow).length,
    0,
  );
  const rest = Children.toArray(children).filter(
    (c) => !(isValidElement(c) && c.type === ItemSelect),
  );
  return (
    <ItemControls {...labels} total={total} selects={selects}>
      {rest}
    </ItemControls>
  );
};
