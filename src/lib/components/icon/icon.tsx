/**
 * Icon Component
 *
 * @fileoverview Generic SVG icon wrapper with type-safe icon selection.
 *
 * @module lib/components/icon/icon
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-17
 */

import { logger } from '@/lib/logging/logger';
import arrow from './icons/arrow.svg';
import hamburger from './icons/hamburger.svg';

import type { FC, SVGProps } from 'react';

/** Names of the icons in the sprite map. */
export type IconType = 'arrow' | 'hamburger';

/**
 * Props for {@link Icon}; every other SVG prop is passed on.
 *
 * @interface IconProps
 * @property {IconType} type - Icon to render
 */
export interface IconProps extends SVGProps<SVGSVGElement> {
  type: IconType;
}

const iconMap: Record<IconType, FC<SVGProps<SVGSVGElement>>> = {
  arrow,
  hamburger,
};

/**
 * Renders one named SVG icon.
 *
 * @component
 * @param {IconProps} props - Component props
 * @param {IconType} props.type - Icon to render
 * @param {string} [props.className=''] - Class names of the SVG
 * @returns {JSX.Element | null} The icon, or null and a warning when the name is unknown
 */
const Icon: FC<IconProps> = ({ type, className = '', ...rest }) => {
  const SvgIcon = iconMap[type];

  if (!SvgIcon) {
    logger.warning('Unknown icon type', { type });
    return null;
  }

  return <SvgIcon className={className} {...rest} />;
};

export default Icon;
