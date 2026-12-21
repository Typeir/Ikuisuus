/**
 * @fileoverview Ability Score Block Component
 * @description Renders a single ability score with its modifier and saving
 * throw.
 *
 * @module modules/character-builder/presentation/stats/abilityScoreBlock
 * @version 3.0.0
 * @author Typeir
 * @since 2026-05-08
 */

'use client';

import { NumericInput } from '@/lib/components/ui/numericInput';
import type { TierLevel } from '@/lib/types/character';
import {
    computeAbilityModifier,
    rollAbilityScore,
} from '@/modules/character-builder/lib/utils/characterStorage';
import { higherTier } from '@/modules/character-builder/lib/utils/grants';
import { computeSaveBonus } from '@/modules/character-builder/lib/utils/proficiencyUtils';
import { IconButton } from '@/lib/components/ui/iconButton';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { formatModifier } from '@/lib/utils/formatModifier';
import { ProficiencyTrack } from '../components/ProficiencyTrack';
import styles from './abilityScoreBlock.module.scss';

/**
 * Props for the AbilityScoreBlock component.
 *
 * @interface AbilityScoreBlockProps
 * @property {string} label - Short display label, e.g. `STR`
 * @property {number} score - Raw ability score value, e.g. `16`
 * @property {TierLevel} saveTier - Saving-throw proficiency tier for this ability
 * @property {number} tierBonus - Character tier bonus used for the save calculation
 * @property {boolean} [editing] - Whether the sheet is in edit mode
 * @property {(score: number) => void} [onChange] - Fired when the score changes in edit mode
 * @property {(tier: TierLevel) => void} [onSaveTierChange] - Fired when a save pip is toggled in edit mode
 * @property {TierLevel} [saveFloor='none'] - Save tier auto-granted by active features; the row shows `higherTier(manual, floor)`
 * @property {string} [abilityKey] - Ability key used in test ids, e.g. `str`
 */
export interface AbilityScoreBlockProps {
  abilityKey?: string;
  label: string;
  score: number;
  saveTier: TierLevel;
  tierBonus: number;
  editing?: boolean;
  onChange?: (score: number) => void;
  onSaveTierChange?: (tier: TierLevel) => void;
  saveFloor?: TierLevel;
}

/**
 * Renders a single ability score with its computed modifier and saving throw.
 *
 * @component
 * @param {AbilityScoreBlockProps} props - Component props
 * @param {string} props.label - Short display label, e.g. `STR`
 * @param {number} props.score - Raw ability score value, e.g. `16`
 * @param {TierLevel} props.saveTier - Saving-throw proficiency tier for this ability
 * @param {number} props.tierBonus - Character tier bonus used for the save calculation
 * @param {boolean} [props.editing] - Whether the sheet is in edit mode
 * @param {(score: number) => void} [props.onChange] - Fired when the score changes in edit mode
 * @param {(tier: TierLevel) => void} [props.onSaveTierChange] - Fired when a save pip is toggled in edit mode
 * @param {TierLevel} [props.saveFloor='none'] - Save tier auto-granted by active features; the row shows `higherTier(manual, floor)`
 * @param {string} [props.abilityKey] - Ability key used in test ids
 * @returns {JSX.Element} Rendered ability score block
 */
export const AbilityScoreBlock: React.FC<AbilityScoreBlockProps> = ({
  abilityKey,
  label,
  score,
  saveTier,
  tierBonus,
  editing = false,
  onChange,
  onSaveTierChange,
  saveFloor = 'none',
}) => {
  const t = useTranslations('characterSheet');
  const mod = computeAbilityModifier(score);
  const modStr = formatModifier(mod);
  const effectiveSaveTier = higherTier(saveTier, saveFloor);
  const saveBonus = computeSaveBonus(effectiveSaveTier, score, tierBonus);
  const saveStr = formatModifier(saveBonus);

  const handleRoll = useCallback(() => {
    onChange?.(rollAbilityScore());
  }, [onChange]);

  return (
    <div
      className={styles.abilityBlock}
      aria-label={`${label}: ${score}, modifier ${modStr}`}>
      <span className={styles.abilityLabel}>{label}</span>
      <span className={styles.abilityMod}>{modStr}</span>
      {editing ? (
        <div
          className={styles.abilityEditRow}
          data-testid={abilityKey ? `builder-ability-${abilityKey}` : undefined}
          data-screenshot-action='set-ability-score'>
          <NumericInput
            value={score}
            min={1}
            max={30}
            size='sm'
            className={styles.abilityScoreInput}
            ariaLabel={label}
            onChange={(v) => onChange?.(v ?? score)}
          />
          <IconButton
            kind='roll'
            shape='square'
            size='s'
            label={t('abilityRollAria', { label })}
            title={t('abilityRollTitle')}
            onClick={handleRoll}
          />
        </div>
      ) : (
        <span className={styles.abilityScore}>{score}</span>
      )}
      <div
        className={styles.saveRow}
        aria-label={t('ariaSavingThrow', { label, bonus: saveStr })}>
        <span className={styles.saveLabel}>{t('saveLabel')}</span>
        <ProficiencyTrack
          currentProficiency={effectiveSaveTier}
          onChange={(tier) => onSaveTierChange?.(tier)}
          readOnly={!editing}
          itemName={`${label}-save`}
          grantedFloor={saveFloor}
          testId={abilityKey ? `builder-save-${abilityKey}` : undefined}
          screenshotAction={editing ? 'set-save-tier' : undefined}
        />
        <span className={styles.saveBonus}>{saveStr}</span>
      </div>
    </div>
  );
};
