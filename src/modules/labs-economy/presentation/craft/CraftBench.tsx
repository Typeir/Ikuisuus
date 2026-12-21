/**
 * @fileoverview Crafting bench of a labs page and the elements that carry its catalogue.
 *
 * @module modules/labs-economy/presentation/craft/CraftBench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import type { ReactNode } from 'react';
import {
  listOf,
  type CraftArmour,
  type CraftArt,
  type CraftAttribute,
  type CraftChassis,
  type CraftEnchant,
  type CraftGem,
  type CraftPurse,
  type CraftRarity,
  type CraftRung,
} from '../../domain/craft/catalogue';
import { marks } from '../charts/markers';
import { CraftWorkbench } from './CraftWorkbench';

/**
 * Carries one chassis.
 *
 * @param {CraftChassis} _props - Chassis.
 * @returns {null} Nothing.
 */
export const CraftChassisMark = (_props: CraftChassis) => null;

/**
 * Carries one art.
 *
 * @param {CraftArt} _props - Art.
 * @returns {null} Nothing.
 */
export const CraftArtMark = (_props: CraftArt) => null;

/**
 * Carries one attribute.
 *
 * @param {CraftAttribute} _props - Attribute.
 * @returns {null} Nothing.
 */
export const CraftAttributeMark = (_props: CraftAttribute) => null;

/**
 * Carries one armour or shield pattern.
 *
 * @param {CraftArmour} _props - Pattern.
 * @returns {null} Nothing.
 */
export const CraftArmourMark = (_props: CraftArmour) => null;

/**
 * Carries one quality rung.
 *
 * @param {CraftRung} _props - Rung.
 * @returns {null} Nothing.
 */
export const CraftRungMark = (_props: CraftRung) => null;

/**
 * Carries one enchantment.
 *
 * @param {CraftEnchant} _props - Enchantment.
 * @returns {null} Nothing.
 */
export const CraftEnchantMark = (_props: CraftEnchant) => null;

/**
 * Carries one jewel.
 *
 * @param {CraftGem} _props - Jewel.
 * @returns {null} Nothing.
 */
export const CraftGemMark = (_props: CraftGem) => null;

/**
 * Carries one wealth track.
 *
 * @param {CraftPurse} _props - Wealth track.
 * @returns {null} Nothing.
 */
export const CraftPurseMark = (_props: CraftPurse) => null;

/**
 * Carries one rarity band.
 *
 * @param {CraftRarity} _props - Rarity band.
 * @returns {null} Nothing.
 */
export const CraftRarityMark = (_props: CraftRarity) => null;

/**
 * Props of the bench.
 *
 * @property {number} surplus - Factor of skilled work, of an enchantment and of a socket.
 * @property {number} jewel - Price of a jewel in materials of its grade.
 * @property {string} counts - Price factors by attribute count, joined by commas.
 * @property {string} ladder - Dice ladder, joined by commas.
 * @property {ReactNode} children - Catalogue elements.
 */
export interface CraftBenchProps {
  surplus: number;
  jewel: number;
  counts: string;
  ladder: string;
  children: ReactNode;
}

/**
 * Renders the bench over the catalogue its child elements carry.
 *
 * @param {CraftBenchProps} props - Price rules and catalogue elements.
 * @returns {JSX.Element} Bench.
 */
export const CraftBench = ({
  surplus,
  jewel,
  counts,
  ladder,
  children,
}: CraftBenchProps) => (
  <CraftWorkbench
    catalogue={{
      chassis: marks(children, CraftChassisMark),
      arts: marks(children, CraftArtMark),
      attributes: marks(children, CraftAttributeMark),
      armours: marks(children, CraftArmourMark),
      rungs: marks(children, CraftRungMark),
      enchants: marks(children, CraftEnchantMark),
      gems: marks(children, CraftGemMark),
      purses: marks(children, CraftPurseMark),
      rarities: marks(children, CraftRarityMark),
      rules: {
        surplus,
        jewel,
        counts: listOf(counts).map(Number),
        ladder: listOf(ladder),
      },
    }}
  />
);
