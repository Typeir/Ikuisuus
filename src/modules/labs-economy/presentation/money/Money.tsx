/**
 * @fileoverview Prices that follow the atlas unit switch, as an html span or an svg text.
 *
 * @module modules/labs-economy/presentation/money/Money
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { useSyncExternalStore, type SVGProps } from 'react';
import { inUnit } from '@/modules/labs-economy/domain/lib/money';
import { readUnit, serverUnit, subscribeUnit } from './unitStore';

/**
 * Props of a price.
 *
 * @property {number | null} [gp] - Price in gp, none for no market.
 * @property {string} [sector] - Price sector, mundane by default.
 */
export interface MoneyProps {
  gp?: number | null;
  sector?: string;
}

/**
 * Returns the unit the unit switch selects.
 *
 * @returns {string} Unit key.
 */
export function useUnit(): string {
  return useSyncExternalStore(subscribeUnit, readUnit, serverUnit);
}

/**
 * Renders a price in the chosen unit.
 *
 * @param {MoneyProps} props - Price and sector.
 * @returns {JSX.Element} Price span.
 */
export const Money = ({ gp = null, sector = 'mundane' }: MoneyProps) => {
  const unit = useUnit();
  return (
    <span data-gp={gp === null ? '' : String(gp)} data-sector={sector}>
      {inUnit(gp, sector, unit)}
    </span>
  );
};

/**
 * Props of an svg price label.
 *
 * @property {number} gp - Price in gp.
 * @property {string} sector - Price sector.
 */
export interface MoneyTextProps extends Omit<
  SVGProps<SVGTextElement>,
  'children'
> {
  gp: number;
  sector: string;
}

/**
 * Renders an svg price label in the chosen unit.
 *
 * @param {MoneyTextProps} props - Price, sector and text attributes.
 * @returns {JSX.Element} Svg text.
 */
export const MoneyText = ({ gp, sector, ...rest }: MoneyTextProps) => {
  const unit = useUnit();
  return (
    <text data-gp={String(gp)} data-sector={sector} {...rest}>
      {inUnit(gp, sector, unit)}
    </text>
  );
};
