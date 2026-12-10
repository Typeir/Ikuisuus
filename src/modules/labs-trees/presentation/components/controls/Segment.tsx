/**
 * @fileoverview Labelled single-choice toggle row of the labs trees widgets.
 *
 * @module modules/labs-trees/presentation/components/controls/Segment
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { ToggleGroup } from '@arkhe/react';

import type { Choice } from '../../copy/treesCopy';
import styles from '../trees.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';

/**
 * Props of a segment.
 *
 * @template {string} T - Value type.
 * @property {string} name - Accessible name of the group.
 * @property {string} [label] - Visible label before the buttons.
 * @property {readonly Choice<T>[]} choices - Values and labels.
 * @property {T} value - Pressed value.
 * @property {(value: T) => void} onChange - Called with a newly pressed value.
 */
export interface SegmentProps<T extends string> {
  name: string;
  label?: string;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Renders a visible label and one pressed button out of several.
 *
 * @template {string} T - Value type.
 * @param {SegmentProps<T>} props - Name, label, choices and value.
 * @returns {React.ReactElement} Segment.
 */
export const Segment = <T extends string>({
  name,
  label,
  choices,
  value,
  onChange,
}: SegmentProps<T>): React.ReactElement => (
  <span className={styles.seg}>
    {label ? <span className={prose.faint}>{label}</span> : null}
    <ToggleGroup
      label={name}
      items={choices.map(([v, l]) => ({ value: v, label: l }))}
      value={[value]}
      onValueChange={(next) =>
        choices.filter(([v]) => v === next[0]).forEach(([v]) => onChange(v))
      }
    />
  </span>
);
