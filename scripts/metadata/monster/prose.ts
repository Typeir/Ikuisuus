/**
 * @fileoverview Reads monster prose the rules grammar does not cover.
 *
 * @module scripts/metadata/monster/prose
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type {
  AutoFailToken,
  ChargeRechargeToken,
  DCToken,
  DeclareResolveToken,
  HitToken,
  MultiattackToken,
  PhaseToken,
  RangeToken,
  SaveToken,
} from '@/lib/types/feature';
import { abilityKey } from '../abilities';
import { plain } from '../textUtils';
import {
  DAMAGE_TYPES,
  DISTANCE,
  MONSTER,
  SAVES,
  SHAPES,
  WORD_NUMBERS,
} from './patterns';

/**
 * Recognizes a DC expression like "DC 16", "DC 10 + Prof + CHA mod".
 *
 * @param {string} text - Input text
 * @returns {DCToken | null} Parsed DC token or null
 */
export function recognizeDC(text: string): DCToken | null {
  const formulaMatch = text.match(SAVES.dcFormula);
  if (formulaMatch) {
    return { formula: formulaMatch[1].trim() };
  }
  const flatMatch = text.match(SAVES.dcFlat);
  if (flatMatch) {
    return { flat: parseInt(flatMatch[1], 10) };
  }
  return null;
}

/**
 * Recognizes a saving throw like "Wisdom saving throw" or "DEX save".
 *
 * @param {string} text - Input text
 * @returns {SaveToken | null} Parsed save token or null
 */
export function recognizeSave(text: string): SaveToken | null {
  const scanner = new RegExp(SAVES.savingThrow.source, 'gi');

  for (
    let match = scanner.exec(text);
    match !== null;
    match = scanner.exec(text)
  ) {
    if (SAVES.notImposed.test(text.slice(0, match.index))) continue;

    const named = match.slice(1).find((group) => group !== undefined);
    if (!named) continue;

    const ability = abilityKey(named);
    if (!ability) continue;

    const dc = recognizeDC(text);
    return { ability, dc: dc ?? {} };
  }

  return null;
}

/**
 * Recognizes a range or area expression like "30-foot cone" or "60 ft radius".
 *
 * @param {string} text - Input text
 * @returns {RangeToken | null} Parsed range token or null
 */
export function recognizeRange(text: string): RangeToken | null {
  const match = text.match(DISTANCE.feet);
  if (!match) return null;
  const result: RangeToken = { distance: Number(match[1]) };
  const afterDist = text.slice(match.index! + match[0].length).toLowerCase();
  const beforeDist = text.slice(0, match.index!).toLowerCase();
  const combined = `${beforeDist} ${afterDist}`;
  for (const shape of SHAPES) {
    if (combined.includes(shape)) {
      result.shape = shape;
      break;
    }
  }
  return result;
}

/**
 * Recognizes a hit and its damage.
 *
 * @description The corpus writes `On a hit, 21 ([% 3d6 +10 slashing %])` and
 * `**Hit**: [% 4d12 +8 force %]`; the average before the dice is optional
 *
 * @param {string} text - Input text
 * @returns {HitToken | null} Parsed hit token or null
 */
export function recognizeHitLine(text: string): HitToken | null {
  const match = text.match(MONSTER.hitLine);
  if (!match || !match[2]) return null;
  const result: HitToken = { dice: match[2].trim() };
  if (match[1]) result.average = parseInt(match[1], 10);
  for (const said of [match[3], match[4]]) {
    const typeLower = said?.toLowerCase();
    if (typeLower && DAMAGE_TYPES.has(typeLower)) {
      result.type = typeLower;
      break;
    }
  }
  return result;
}

/**
 * Recognizes a multiattack description like
 * "makes two claw attacks and one bite attack".
 *
 * @param {string} text - Input text
 * @returns {MultiattackToken | null} Parsed multiattack token or null
 */
export function recognizeMultiattack(text: string): MultiattackToken | null {
  if (!MONSTER.multiattack.test(text)) return null;
  const segments = text.split(/\band\b|\bor\b/i);
  const attacks: { name: string; count: number }[] = [];
  for (const segment of segments) {
    const match = segment.match(MONSTER.attackSegment);
    if (!match) continue;
    const countWord = match[1].toLowerCase();
    const count = WORD_NUMBERS[countWord] ?? parseInt(countWord, 10);
    if (isNaN(count)) continue;
    attacks.push({ name: plain(match[2]).toLowerCase(), count });
  }
  if (attacks.length === 0) return null;
  const hasOr = /\bor\b/i.test(text);
  const hasAnd = /\band\b/i.test(text);
  let mode: 'all' | 'exclusive' | 'flexible' = 'all';
  if (hasOr && !hasAnd) mode = 'exclusive';
  else if (hasOr && hasAnd) mode = 'flexible';
  const conditionMatch = text.match(MONSTER.condition);
  return {
    attacks,
    mode,
    condition: conditionMatch ? conditionMatch[1].trim() : undefined,
  };
}

/**
 * Recognizes a phase threshold like "Wounded (75%)" or "Slain".
 *
 * @param {string} text - Input text
 * @returns {PhaseToken | null} Parsed phase token or null
 */
export function recognizePhaseThreshold(text: string): PhaseToken | null {
  const nameMatch = text.match(MONSTER.phaseThreshold);
  if (nameMatch) {
    return {
      name: plain(nameMatch[1]).toLowerCase(),
      threshold: parseInt(nameMatch[2], 10),
    };
  }
  if (MONSTER.phaseSlain.test(text)) {
    return { name: 'slain', threshold: 'slain' };
  }
  return null;
}

/**
 * Recognizes a declare/resolve marker in stratagem text.
 *
 * @param {string} text - Input text
 * @returns {DeclareResolveToken | null} Parsed declare/resolve token or null
 */
export function recognizeDeclareResolve(
  text: string,
): DeclareResolveToken | null {
  const match = text.match(MONSTER.declareResolve);
  if (!match) return null;
  return { phase: match[1].toLowerCase() as 'declare' | 'resolve' };
}

/**
 * Recognizes an auto-fail/auto-succeed saving throw mechanic.
 *
 * @param {string} text - Input text
 * @returns {AutoFailToken | null} Parsed auto-fail token or null
 */
export function recognizeAutoFail(text: string): AutoFailToken | null {
  const match = text.match(SAVES.autoFail);
  if (!match) return null;
  return { fails: match[1].toLowerCase().startsWith('fail') };
}

/**
 * Recognizes a charge-recharge notation like "(3 charges, Recharge 5-6)".
 *
 * @param {string} text - Input text
 * @returns {ChargeRechargeToken | null} Parsed charge-recharge token or null
 */
export function recognizeChargeRecharge(
  text: string,
): ChargeRechargeToken | null {
  const match = text.match(MONSTER.chargeRecharge);
  if (!match) return null;
  const min = parseInt(match[2], 10);
  return {
    charges: parseInt(match[1], 10),
    min,
    max: match[3] ? parseInt(match[3], 10) : min,
  };
}
