/**
 * @fileoverview Toggle group that recolours the counters it wraps and shows the matching legend.
 *
 * @module modules/labs-economy/presentation/controls/ColourSwitch
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { ToggleGroup, type ToggleItem } from '@arkhe/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './controls.module.scss';

/**
 * Props of the colour switch.
 *
 * @property {string} label - Accessible name of the group.
 * @property {string} title - Visible name before the toggles.
 * @property {ToggleItem[]} items - Colour modes, the first one active.
 * @property {ReactNode} children - Legends and charts it recolours.
 */
export interface ColourSwitchProps {
  label: string;
  title: string;
  items: ToggleItem[];
  children: ReactNode;
}

/**
 * Renders the colour toggles and applies the mode to the wrapped legends and charts.
 *
 * @param {ColourSwitchProps} props - Names, modes and wrapped content.
 * @returns {JSX.Element} Switch and content.
 */
export const ColourSwitch = ({
  label,
  title,
  items,
  children,
}: ColourSwitchProps) => {
  const [mode, setMode] = useState(items[0].value);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current as HTMLDivElement;
    root
      .querySelectorAll('svg[data-colour]')
      .forEach((svg) => svg.setAttribute('data-colour', mode));
    root.querySelectorAll<HTMLElement>('[data-for]').forEach((el) => {
      el.hidden = el.dataset.for !== mode;
    });
  }, [mode]);
  return (
    <div ref={ref}>
      <div className={styles.controls}>
        <span>{title}</span>
        <ToggleGroup
          label={label}
          items={items}
          value={[mode]}
          onValueChange={(v) => v[0] && setMode(v[0])}
        />
      </div>
      {children}
    </div>
  );
};
