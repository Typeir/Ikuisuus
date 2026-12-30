/**
 * @fileoverview Quality grades of a material, with the tiers each serves and the Lethality it drops from.
 * @module modules/library/domain/materialGrades
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

/**
 * One quality grade of a material.
 *
 * @property {string} name - Grade name in lower case
 * @property {number} from - First tier the grade serves
 * @property {number} to - Last tier the grade serves
 * @property {number | null} lethality - Lowest Lethality that drops it, null for any
 */
export interface MaterialGrade {
  name: string;
  from: number;
  to: number;
  lethality: number | null;
}

/**
 * The six grades from Mundane, in order.
 */
export const MATERIAL_GRADES: readonly MaterialGrade[] = [
  { name: 'mundane', from: 1, to: 2, lethality: null },
  { name: 'enhanced', from: 3, to: 4, lethality: 7 },
  { name: 'superior', from: 5, to: 6, lethality: 13 },
  { name: 'supreme', from: 7, to: 8, lethality: 19 },
  { name: 'perfected', from: 9, to: 9, lethality: 25 },
  { name: 'true', from: 10, to: 10, lethality: 28 },
];

/**
 * Finds the grade a quality text names.
 *
 * @param {unknown} quality - Quality slot value
 * @returns {number} Index into the grades, -1 when the text names none
 *
 * @example
 * gradeIndex('Superior'); // 2
 */
export function gradeIndex(quality: unknown): number {
  if (typeof quality !== 'string') return -1;
  const words: string[] = quality.toLowerCase().match(/[a-z]+/g) ?? [];
  return MATERIAL_GRADES.findIndex((grade) => words.includes(grade.name));
}
