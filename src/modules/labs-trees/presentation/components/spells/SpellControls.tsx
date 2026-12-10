/**
 * @fileoverview Placement and side-effect switches and the number knobs of the spell-tier page.
 *
 * @module modules/labs-trees/presentation/components/spells/SpellControls
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { TextInput } from '@arkhe/react';

import type { SpellKnobs } from '../../../domain/spells/model';
import type { SpellsCopy } from '../../copy/treesCopy';
import { Segment } from '../controls/Segment';
import vocationStyles from '../vocation/vocation.module.scss';
import styles from './spells.module.scss';

/**
 * Props of the spell controls.
 *
 * @property {SpellKnobs} knobs - Current knobs.
 * @property {(value: string) => void} onPlace - Sets the placement mode.
 * @property {(value: string) => void} onSide - Sets the side-effect switch from its button value.
 * @property {(key: string, raw: string) => void} onKnob - Sets a number knob from its raw text.
 * @property {(raw: string) => void} onBase - Sets the base casts from raw text.
 * @property {SpellsCopy} copy - Interface text.
 */
export interface SpellControlsProps {
  knobs: SpellKnobs;
  onPlace: (value: string) => void;
  onSide: (value: string) => void;
  onKnob: (key: string, raw: string) => void;
  onBase: (raw: string) => void;
  copy: SpellsCopy;
}

/**
 * Number knob values by key.
 *
 * @param {SpellKnobs} k - Knobs.
 * @param {string} key - Knob key.
 * @returns {number} Value.
 */
function knobValue(k: SpellKnobs, key: string): number {
  return key === 'acc' ? k.acc : key === 'upt' ? k.upt : k.swings;
}

/**
 * Renders the two switches and four number inputs.
 *
 * @param {SpellControlsProps} props - Knobs, actions and text.
 * @returns {React.ReactElement} Controls.
 */
export const SpellControls = ({
  knobs,
  onPlace,
  onSide,
  onKnob,
  onBase,
  copy,
}: SpellControlsProps): React.ReactElement => (
  <div className={styles.controls}>
    <div className={vocationStyles.top}>
      <Segment
        name={copy.placement}
        label={copy.placement}
        choices={copy.places}
        value={knobs.place}
        onChange={onPlace}
      />
      <Segment
        name={copy.side}
        label={copy.side}
        choices={copy.sides}
        value={String(knobs.side)}
        onChange={onSide}
      />
      {copy.knobs.map(([key, label, min, max, step]) => (
        <label key={key} className={styles.knob}>
          {label}{' '}
          <TextInput
            type='number'
            min={min}
            max={max}
            step={step}
            defaultValue={knobValue(knobs, key)}
            onChange={(e) => onKnob(key, e.currentTarget.value)}
          />
        </label>
      ))}
      <label className={styles.knob}>
        {copy.base}{' '}
        <TextInput
          type='number'
          min='1'
          max='9'
          defaultValue={knobs.base}
          onChange={(e) => onBase(e.currentTarget.value)}
        />
      </label>
    </div>
  </div>
);
