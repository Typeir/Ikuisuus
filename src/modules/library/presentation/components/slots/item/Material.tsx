/**
 * @fileoverview Material card.
 * @description Prints the slots of a material as rows, then its chart, then the page text.
 *
 * @module modules/library/presentation/components/slots/item/Material
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

'use client';

import {
  MATERIAL_SLOT_NAMES,
  type MaterialSlotName,
  type SlotProps,
} from '@/modules/library/domain/slots';
import React, { type ReactNode } from 'react';
import {
  cleanChildren,
  collectSlotEntries,
  inlineValue,
  SlotRow,
  splitSlotRuns,
} from '../utils/slotElements';
import MaterialChart from './MaterialChart';

/**
 * Props of the material card.
 *
 * @property {ReactNode} [children] - Page text and slot elements
 */
export type MaterialProps = SlotProps<MaterialSlotName> & {
  children?: ReactNode;
};

/**
 * Material card component.
 *
 * @param {MaterialProps} props - Slot values and children
 * @returns {JSX.Element} The material section
 */
const Material: React.FC<MaterialProps> = ({ children, ...slots }) => {
  const { entries, kept } = splitSlotRuns(
    cleanChildren(children),
    MATERIAL_SLOT_NAMES,
  );
  const values = Object.fromEntries(
    collectSlotEntries(MATERIAL_SLOT_NAMES, slots, entries).map((entry) => [
      entry.name,
      entry.value,
    ]),
  ) as Partial<Record<MaterialSlotName, ReactNode>>;
  const rows = MATERIAL_SLOT_NAMES.filter((name) => values[name] !== undefined);

  return (
    <section data-heirloom data-item-kind='material'>
      {rows.length > 0 && (
        <p data-slot-grid data-item-stats>
          {rows.map((name) => (
            <SlotRow key={name} name={name} host='Material'>
              {inlineValue(values[name])}
            </SlotRow>
          ))}
        </p>
      )}
      <MaterialChart quality={values.quality} />
      {kept}
    </section>
  );
};

Material.displayName = 'Material';

export default Material;
