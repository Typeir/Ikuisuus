/**
 * @fileoverview Reads the numbers of a monster feature from its slots, clauses and prose.
 *
 * @module scripts/metadata/monster/featureFields
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { ClauseBody } from '@/lib/rules-grammar';
import type { AttackToken, MonsterFeature } from '@/lib/types/feature';
import { abilityName } from '../abilities';
import { effectsOf } from '../golden/views';
import {
  CONCENTRATION,
  DAMAGE_TYPES,
  DISTANCE,
  ENRICHMENT,
  MONSTER,
  SPELLCASTING,
} from './patterns';
import {
  recognizeAutoFail,
  recognizeChargeRecharge,
  recognizeHitLine,
  recognizeRange,
  recognizeSave,
} from './prose';
import { slotText, wholeNumber, type Slots } from './statSlots';

/**
 * What a feature states.
 *
 * @property {Slots} own - Slots of its component
 * @property {Slots} slots - The same with those of its unnamed inner components
 * @property {string} text - Its headings and prose in source order
 * @property {ClauseBody[]} clauses - Its sentences the grammar read
 */
export interface FeatureText {
  own: Slots;
  slots: Slots;
  text: string;
  clauses: ClauseBody[];
}

/** A die range a feature recharges on. */
const RECHARGE = /(\d+)(?:\s*[–-]\s*(\d+))?/;

/**
 * Reads the attack of a feature.
 *
 * @param {FeatureText} feature - Feature
 * @returns {AttackToken | undefined} Attack, undefined for a caster's accuracy
 */
export function readAttack({
  slots,
  text,
}: FeatureText): AttackToken | undefined {
  const bonus = wholeNumber(slotText(slots, 'accuracy'));
  if (bonus === undefined) return undefined;
  const reach = slots.reach?.units?.[0]?.value;
  const [normal, long] = slots.range?.units ?? [];
  const named = text.match(MONSTER.namedAttack)?.[1].toLowerCase();
  if (reach === undefined && !normal && !named) return undefined;

  const ranged = reach === undefined && (normal || named === 'ranged');
  const inProse = text.match(DISTANCE.reach)?.[1];
  const reached = reach ?? (inProse ? Number(inProse) : undefined);
  return {
    type: ranged ? 'ranged' : 'melee',
    bonus,
    targets:
      `${slots.targets?.text ?? ''}\n${text}`
        .match(MONSTER.targets)?.[0]
        .toLowerCase() ?? '',
    ...(reached === undefined ? {} : { reach: reached }),
    ...(normal
      ? { range: { normal: normal.value, ...(long && { long: long.value }) } }
      : {}),
  };
}

/**
 * Reads the difficulty of a save that states none, from the slots of its block.
 *
 * @param {Slots} slots - Slots
 * @returns {number} Difficulty, 0 when the block gives none
 */
function slotDifficulty(slots: Slots): number {
  const accuracy = wholeNumber(slotText(slots, 'accuracy'));
  return (
    wholeNumber(slotText(slots, 'saveDc')) ??
    (accuracy === undefined ? 0 : 10 + accuracy)
  );
}

/**
 * Reads the first save a feature asks for.
 *
 * @param {FeatureText} feature - Feature
 * @returns {MonsterFeature['saving_throw']} Ability and difficulty
 */
export function readSave({
  slots,
  text,
  clauses,
}: FeatureText): MonsterFeature['saving_throw'] {
  const clause = clauses.find((entry) => entry.rule === 'save');
  if (clause?.rule === 'save') {
    return {
      ability: clause.stat,
      dc: wholeNumber(clause.dc) ?? slotDifficulty(slots),
    };
  }
  const save = recognizeSave(text);
  return save
    ? { ability: save.ability, dc: save.dc.flat ?? slotDifficulty(slots) }
    : undefined;
}

/**
 * Reads the damage of a feature: its hit, else the damage of its first save.
 *
 * @param {FeatureText} feature - Feature
 * @returns {Pick<MonsterFeature, 'damage' | 'damageType'>} Dice and type
 */
export function readDamage({
  text,
  clauses,
}: FeatureText): Pick<MonsterFeature, 'damage' | 'damageType'> {
  const hit = recognizeHitLine(text);
  if (hit) {
    return { damage: hit.dice, ...(hit.type ? { damageType: hit.type } : {}) };
  }
  const [stated] = clauses
    .filter(({ rule }) => rule === 'save')
    .flatMap(effectsOf)
    .flatMap(({ damage }) => damage)
    .filter(({ dice }) => dice !== undefined);
  if (stated) {
    return {
      damage: stated.dice,
      ...(stated.types.length > 0 ? { damageType: stated.types[0] } : {}),
    };
  }
  const [, average, dice, type = ''] = text.match(ENRICHMENT.saveDamage) ?? [];
  const damageType = type.toLowerCase();
  return DAMAGE_TYPES.has(damageType)
    ? { damage: dice?.trim() ?? average, damageType }
    : {};
}

/**
 * Reads when a feature recharges.
 *
 * @param {string} name - Name of the feature
 * @param {Slots} slots - Slots
 * @returns {MonsterFeature['recharge']} Die range
 */
export function readRecharge(
  name: string,
  slots: Slots,
): MonsterFeature['recharge'] {
  const charged = recognizeChargeRecharge(name);
  if (charged) {
    return { min: charged.min, max: charged.max, charges: charged.charges };
  }
  const match =
    name.match(ENRICHMENT.rechargeSuffix) ??
    slotText(slots, 'recharge')?.match(RECHARGE);
  if (!match) return undefined;
  const min = Number(match[1]);
  return { min, max: match[2] ? Number(match[2]) : min };
}

/**
 * Reads the numbers of a caster.
 *
 * @param {FeatureText} feature - Feature
 * @returns {MonsterFeature['spellcasting']} Casting data, undefined when it states none
 */
export function readSpellcasting({
  slots,
  text,
}: FeatureText): MonsterFeature['spellcasting'] {
  const captured = (pattern: RegExp): string | undefined =>
    text.match(pattern)?.slice(1).find(Boolean);
  const ability = captured(SPELLCASTING.ability);
  const dc = slotText(slots, 'saveDc') ?? captured(SPELLCASTING.dc);
  const accuracy =
    slotText(slots, 'accuracy') ?? captured(SPELLCASTING.attackBonus);
  const rows = Object.fromEntries(
    [...text.matchAll(new RegExp(SPELLCASTING.slotCell.source, 'gi'))].map(
      ([, level, count]) => [Number(level), Number(count)],
    ),
  );
  if (!dc && !accuracy && !ability && Object.keys(rows).length === 0) {
    return undefined;
  }
  return {
    ability: ability
      ? (abilityName(ability) ?? ability).toLowerCase()
      : 'unknown',
    dc: wholeNumber(dc) ?? 0,
    attack_bonus: wholeNumber(accuracy) ?? 0,
    slots: rows,
  };
}

/**
 * Fills a feature with what its text states.
 *
 * @param {MonsterFeature} feature - Feature, changed in place
 * @param {FeatureText} stated - What it states
 */
export function fillFeature(
  feature: MonsterFeature,
  stated: FeatureText,
): void {
  const { own, slots, text } = stated;
  const attack = readAttack(stated);
  const save = readSave(stated);
  const range = recognizeRange(
    [
      own.reach?.text,
      own.range?.text,
      own.targets?.text,
      text,
      slots.reach?.text,
      slots.range?.text,
    ]
      .filter(Boolean)
      .join('\n'),
  );
  const autoFail = recognizeAutoFail(text);
  const crit = text.match(ENRICHMENT.critRange);

  if (attack) feature.attack = attack;
  Object.assign(feature, readDamage(stated));
  if (save) feature.saving_throw = save;
  if (range) feature.target = { type: range.shape, range: range.distance };
  if (autoFail) {
    feature.auto_fail_saves = autoFail.fails;
    feature.flags.push('auto_fail');
  }
  if (ENRICHMENT.escalation.test(text)) feature.flags.push('escalation');
  if (CONCENTRATION.test(text) && feature.trigger !== 'passive') {
    feature.flags.push('weird_mechanic');
  }
  if (ENRICHMENT.reactionTrigger.test(text)) feature.trigger = 'reaction';
  if (crit) feature.meta = { ...feature.meta, critRange: crit[1] };
}
