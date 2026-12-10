/**
 * @fileoverview Toggle group that picks the unit every atlas price shows in.
 *
 * @module modules/labs-economy/presentation/controls/UnitSwitch
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { ToggleGroup, type ToggleItem } from '@arkhe/react';
import { useUnit } from '../money/Money';
import { writeUnit } from '../money/unitStore';

/**
 * Props of the unit switch.
 *
 * @property {string} label - Accessible name of the group.
 * @property {ToggleItem[]} items - Units and their labels.
 */
export interface UnitSwitchProps {
  label: string;
  items: ToggleItem[];
}

/**
 * Renders the unit toggles and stores the choice.
 *
 * @param {UnitSwitchProps} props - Name and units.
 * @returns {JSX.Element} Toggle group.
 */
export const UnitSwitch = ({ label, items }: UnitSwitchProps) => {
  const unit = useUnit();
  return (
    <ToggleGroup
      label={label}
      items={items}
      value={[unit]}
      onValueChange={(v) => v[0] && writeUnit(v[0])}
    />
  );
};
