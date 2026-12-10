/**
 * @fileoverview Fuzzy price, inline with a rich tooltip or full width, and its legend.
 *
 * @module modules/labs-economy/presentation/charts/Fuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { RichTip, richTipAttrs } from '@arkhe/react';
import { useId, type ReactNode } from 'react';
import {
  fuzzKey,
  fuzzSvg,
  type FuzzInput,
  type FuzzMark,
} from '@/modules/labs-economy/domain/charts/fuzz';
import styles from './charts.module.scss';
import { spaced } from '../blocks/Keys';
import { SvgTree } from './SvgTree';

/**
 * Props of a fuzzy price.
 *
 * @property {string} [sub] - Note line under the name.
 */
export interface FuzzProps extends FuzzInput {
  sub?: string;
}

/**
 * Renders a fuzzy price band, inline with its full render in a tooltip or full width with its name.
 *
 * @param {FuzzProps} props - Band, floor, sector, size, name and note.
 * @returns {JSX.Element} Fuzzy price.
 */
export const Fuzz = ({
  size = 'inline',
  name = '',
  sub = '',
  ...band
}: FuzzProps) => {
  const tipId = useId();
  const full = <SvgTree node={fuzzSvg({ ...band, name, size: 'full' })} />;
  if (size === 'full') {
    return (
      <div className={styles['fuzz-row']}>
        {name && (
          <div className={styles['fz-name']}>
            <b>{name}</b>
            {sub && <span className={styles['fz-sub']}>{' ' + sub}</span>}
          </div>
        )}
        <div className={styles['fz-scroll']}>{full}</div>
      </div>
    );
  }
  return (
    <span
      className={styles.fuzz}
      tabIndex={0}
      data-fuzz=''
      {...richTipAttrs(tipId)}
      aria-label={`${name}: usual price band`}>
      <SvgTree node={fuzzSvg({ ...band, name, size: 'inline' })} />
      <RichTip id={tipId} inline>
        <b>{name}</b>
        {sub && <div className={styles['fz-sub']}>{sub}</div>}
        {full}
      </RichTip>
    </span>
  );
};

/**
 * Props of one legend key.
 *
 * @property {FuzzMark} mark - Key drawn.
 * @property {ReactNode} children - Label.
 */
export interface FuzzKeyProps {
  mark: FuzzMark;
  children: ReactNode;
}

/**
 * Renders one key of the fuzzy price legend.
 *
 * @param {FuzzKeyProps} props - Key and label.
 * @returns {JSX.Element} Legend item.
 */
export const FuzzKey = ({ mark, children }: FuzzKeyProps) => (
  <span>
    <SvgTree node={fuzzKey(mark)} />
    {children}
  </span>
);

/**
 * Props of the fuzzy price legend.
 *
 * @property {ReactNode} children - Keys.
 */
export interface FuzzLegendProps {
  children: ReactNode;
}

/**
 * Renders the fuzzy price legend.
 *
 * @param {FuzzLegendProps} props - Keys.
 * @returns {JSX.Element} Legend.
 */
export const FuzzLegend = ({ children }: FuzzLegendProps) => (
  <div className={styles['fz-legend']}>{spaced(children)}</div>
);
