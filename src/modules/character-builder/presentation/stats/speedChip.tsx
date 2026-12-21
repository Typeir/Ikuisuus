/**
 * @fileoverview Speed combat stat chip — movement speed with bloodline speed
 * panel and lockable edit mode.
 *
 * @module modules/character-builder/presentation/stats/speedChip
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-20
 */

'use client';

import { NumericInput } from '@/lib/components/ui/numericInput';
import { SpeedPanel } from '@/modules/character-builder/presentation/atoms/speedPanel';
import { useTranslations } from 'next-intl';
import { memo } from 'react';
import styles from '../CharacterSheet/characterSheet.module.scss';
import { LockBtn } from './lockBtn';

/**
 * Props for the speed chip.
 *
 * @interface SpeedChipProps
 * @property {number | null} speedOverride - Speed entered by hand, or null
 * @property {string[]} bloodlineSpeeds - Speeds the bloodline grants
 * @property {string} speedDisplay - Speed as displayed
 * @property {(k: string) => boolean} isUnlocked - Tells whether a stat is in edit mode
 * @property {(k: string) => void} toggle - Switches the edit mode of a stat
 * @property {(speedOverride: number | null) => void} onChange - Fires when the override is edited
 */
export interface SpeedChipProps {
  speedOverride: number | null;
  bloodlineSpeeds: string[];
  speedDisplay: string;
  isUnlocked: (k: string) => boolean;
  toggle: (k: string) => void;
  onChange: (speedOverride: number | null) => void;
}

/** Speed chip with bloodline speed panel and lockable edit mode. */
const SpeedChip = ({
  speedOverride,
  bloodlineSpeeds,
  speedDisplay,
  isUnlocked,
  toggle,
  onChange,
}: SpeedChipProps) => {
  const tCommon = useTranslations('common');
  const u = isUnlocked('speed');
  return (
    <div className={styles.statChip}>
      <LockBtn isUnlocked={isUnlocked} toggle={toggle} k='speed' />
      <div className={styles.statChipLabelRow}>
        <span className={styles.statChipLabel}>{tCommon('speed')}</span>
        <SpeedPanel bloodlineSpeeds={bloodlineSpeeds ?? []} />
      </div>
      {u ? (
        <NumericInput
          value={speedOverride ?? 30}
          min={0}
          max={999}
          size='sm'
          ariaLabel={tCommon('speed')}
          onChange={(v) => onChange(v ?? null)}
        />
      ) : (
        <span className={styles.statChipValue}>{speedDisplay}</span>
      )}
    </div>
  );
};

/** Memoized speed chip. */
export const SpeedChipMemo = memo(SpeedChip);
