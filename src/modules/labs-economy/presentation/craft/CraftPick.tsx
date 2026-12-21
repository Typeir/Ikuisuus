/**
 * @fileoverview Labelled toggle row of the crafting bench.
 *
 * @module modules/labs-economy/presentation/craft/CraftPick
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

'use client';

import { ToggleGroup } from '@arkhe/react';

import styles from './craft.module.scss';

/**
 * Props of a pick row.
 *
 * @property {string} label - Visible label and accessible name.
 * @property {readonly string[]} items - Choices in order.
 * @property {readonly string[]} value - Pressed choices.
 * @property {boolean} [multiple] - Whether several may be pressed.
 * @property {(value: readonly string[]) => void} onChange - Called with the pressed choices.
 */
export interface CraftPickProps {
  label: string;
  items: readonly string[];
  value: readonly string[];
  multiple?: boolean;
  onChange: (value: readonly string[]) => void;
}

/**
 * Renders a label and a row of toggles.
 *
 * @param {CraftPickProps} props - Label, choices and value.
 * @returns {React.ReactElement} Row.
 */
export const CraftPick = ({
  label,
  items,
  value,
  multiple = false,
  onChange,
}: CraftPickProps): React.ReactElement => (
  <div className={styles.pick}>
    <span className={styles.label}>{label}</span>
    <ToggleGroup
      label={label}
      items={items.map((item) => ({ value: item, label: item }))}
      value={value}
      multiple={multiple}
      onValueChange={onChange}
    />
  </div>
);
