/**
 * @fileoverview Atlas bar at the top of each economy page, holding the unit switch and the page tooltip.
 *
 * @module modules/labs-economy/presentation/controls/AtlasBar
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import { DelegatedTip } from '@/modules/labs/presentation/stopgaps/DelegatedTip';
import { marks } from '../charts/markers';
import styles from './controls.module.scss';
import { UnitSwitch } from './UnitSwitch';

/**
 * Props of a unit choice.
 *
 * @property {string} unit - Unit key.
 * @property {ReactNode} children - Button label.
 */
export interface UnitChoiceProps {
  unit: string;
  children: ReactNode;
}

/**
 * Carries one unit of the unit switch.
 *
 * @param {UnitChoiceProps} _props - Unit and label.
 * @returns {null} Nothing.
 */
export const UnitChoice = (_props: UnitChoiceProps) => null;

/**
 * Props of the atlas bar.
 *
 * @property {string} label - Accessible name of the unit switch.
 * @property {ReactNode} children - Unit choices.
 */
export interface AtlasBarProps {
  label: string;
  children: ReactNode;
}

/**
 * Renders the unit switch from its choices and mounts the page tooltip.
 *
 * @param {AtlasBarProps} props - Name and choices.
 * @returns {JSX.Element} Bar.
 */
export const AtlasBar = ({ label, children }: AtlasBarProps) => {
  const items = marks(children, UnitChoice).map((c) => ({
    value: c.unit,
    label: String(c.children),
  }));
  return (
    <div className={styles.bar} data-chrome=''>
      <UnitSwitch label={label} items={items} />
      <DelegatedTip />
    </div>
  );
};
