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
 * @property {string} name - Accessible name of the group.
 * @property {string} [label] - Visible label before the buttons.
 * @property {readonly Choice[]} choices - Values and labels.
 * @property {string} value - Pressed value.
 * @property {(value: string) => void} onChange - Called with a newly pressed value.
 */
export interface SegmentProps {
  name: string;
  label?: string;
  choices: readonly Choice[];
  value: string;
  onChange: (value: string) => void;
}

/**
 * Renders a visible label and one pressed button out of several.
 *
 * @param {SegmentProps} props - Name, label, choices and value.
 * @returns {React.ReactElement} Segment.
 */
export const Segment = ({
  name,
  label,
  choices,
  value,
  onChange,
}: SegmentProps): React.ReactElement => (
  <span className={styles.seg}>
    {label ? <span className={prose.faint}>{label}</span> : null}
    <ToggleGroup
      label={name}
      items={choices.map(([v, l]) => ({ value: v, label: l }))}
      value={[value]}
      onValueChange={(next) => onChange(next[0])}
    />
  </span>
);
