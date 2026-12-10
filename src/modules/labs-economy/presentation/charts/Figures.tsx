/**
 * @fileoverview The rulers, notches and creature swarm figures, with their data written as child elements.
 *
 * @module modules/labs-economy/presentation/charts/Figures
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import {
  notchesFigure,
  rulersFigure,
  swarmFigure,
  type CreatureInput,
  type GradeBandInput,
  type NotchRungInput,
  type RulerInput,
} from '@/modules/labs-economy/domain/charts/figures';
import { Caption } from '../blocks/Keys';
import { marks, pick } from './markers';
import { chartClass, SvgTree } from './SvgTree';

/**
 * Carries one ruler.
 *
 * @param {RulerInput} _props - Ruler data.
 * @returns {null} Nothing.
 */
export const Ruler = (_props: RulerInput) => null;

/**
 * Props of the rulers figure.
 *
 * @property {number[]} ticks - Tick values in gp.
 * @property {string} ariaLabel - Accessible name.
 * @property {ReactNode} children - Ruler and caption elements.
 */
export interface RulersProps {
  ticks: number[];
  ariaLabel: string;
  children: ReactNode;
}

/**
 * Renders the rulers figure.
 *
 * @param {RulersProps} props - Ticks, name and elements.
 * @returns {JSX.Element} Figure.
 */
export const Rulers = ({ ticks, ariaLabel, children }: RulersProps) => (
  <figure className={chartClass('chart')}>
    <SvgTree node={rulersFigure(ticks, marks(children, Ruler), ariaLabel)} />
    {pick(children, [Caption])}
  </figure>
);

/**
 * Carries one rung of the notch figure.
 *
 * @param {NotchRungInput} _props - Rung data.
 * @returns {null} Nothing.
 */
export const NotchRung = (_props: NotchRungInput) => null;

/**
 * Props of the notch figure.
 *
 * @property {string} ariaLabel - Accessible name.
 * @property {ReactNode} children - Rung elements.
 */
export interface NotchesProps {
  ariaLabel: string;
  children: ReactNode;
}

/**
 * Renders the notch figure.
 *
 * @param {NotchesProps} props - Name and rungs.
 * @returns {JSX.Element} Figure.
 */
export const Notches = ({ ariaLabel, children }: NotchesProps) => (
  <figure className={chartClass('chart')}>
    <SvgTree node={notchesFigure(marks(children, NotchRung), ariaLabel)} />
  </figure>
);

/**
 * Carries one grade band of the swarm.
 *
 * @param {GradeBandInput} _props - Band data.
 * @returns {null} Nothing.
 */
export const GradeBand = (_props: GradeBandInput) => null;

/**
 * Carries one creature of the swarm.
 *
 * @param {CreatureInput} _props - Creature data.
 * @returns {null} Nothing.
 */
export const Creature = (_props: CreatureInput) => null;

/**
 * Props of the creature swarm.
 *
 * @property {string} ariaLabel - Accessible name.
 * @property {string} axisLabel - Axis title.
 * @property {ReactNode} children - Band, creature and caption elements.
 */
export interface CreatureSwarmProps {
  ariaLabel: string;
  axisLabel: string;
  children: ReactNode;
}

/**
 * Renders the creature swarm.
 *
 * @param {CreatureSwarmProps} props - Names and elements.
 * @returns {JSX.Element} Figure.
 */
export const CreatureSwarm = ({
  ariaLabel,
  axisLabel,
  children,
}: CreatureSwarmProps) => (
  <figure className={chartClass('chart')}>
    <SvgTree
      node={swarmFigure(
        marks(children, GradeBand),
        marks(children, Creature),
        ariaLabel,
        axisLabel,
      )}
    />
    {pick(children, [Caption])}
  </figure>
);
