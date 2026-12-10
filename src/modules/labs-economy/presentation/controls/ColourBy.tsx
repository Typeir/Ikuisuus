/**
 * @fileoverview Colour mode switch whose modes are written as child elements in the MDX.
 *
 * @module modules/labs-economy/presentation/controls/ColourBy
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { Children, isValidElement, type ReactNode } from 'react';
import { marks } from '../charts/markers';
import { ColourSwitch } from './ColourSwitch';

/**
 * Props of a colour mode.
 *
 * @property {string} value - Mode key.
 * @property {ReactNode} children - Button label.
 */
export interface ColourChoiceProps {
  value: string;
  children: ReactNode;
}

/**
 * Carries one colour mode.
 *
 * @param {ColourChoiceProps} _props - Mode and label.
 * @returns {null} Nothing.
 */
export const ColourChoice = (_props: ColourChoiceProps) => null;

/**
 * Props of the colour mode switch.
 *
 * @property {string} label - Accessible name of the group.
 * @property {string} title - Visible name.
 * @property {ReactNode} children - Modes, legends and the chart.
 */
export interface ColourByProps {
  label: string;
  title: string;
  children: ReactNode;
}

/**
 * Renders the colour switch around the legends and chart it recolours.
 *
 * @param {ColourByProps} props - Names and children.
 * @returns {JSX.Element} Switch.
 */
export const ColourBy = ({ label, title, children }: ColourByProps) => {
  const items = marks(children, ColourChoice).map((c) => ({
    value: c.value,
    label: String(c.children),
  }));
  const rest = Children.toArray(children).filter(
    (c) => !(isValidElement(c) && c.type === ColourChoice),
  );
  return (
    <ColourSwitch label={label} title={title} items={items}>
      {rest}
    </ColourSwitch>
  );
};
