/**
 * @fileoverview Slot schema of the material card.
 * @module modules/library/domain/materialSlots
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

/**
 * Header slots of a material, in display order.
 */
export const MATERIAL_SLOTS = {
  quality: 'Quality',
  availability: 'Availability',
  burden: 'Burden',
  price: 'Price',
} as const;

/**
 * Material slot names.
 */
export type MaterialSlotName = keyof typeof MATERIAL_SLOTS;

/**
 * Material slot names in display order.
 */
export const MATERIAL_SLOT_NAMES = Object.keys(
  MATERIAL_SLOTS,
) as MaterialSlotName[];
