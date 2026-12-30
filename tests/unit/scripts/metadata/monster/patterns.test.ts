/**
 * @fileoverview Unit tests for the patterns of monster prose.
 *
 * @module tests/unit/scripts/metadata/monster/patterns.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  CONCENTRATION,
  DAMAGE_TYPES,
  DISTANCE,
  ENRICHMENT,
  MONSTER,
  SAVES,
  SHAPES,
  SPELLCASTING,
  WORD_NUMBERS,
} from '@scripts/metadata/monster/patterns';
import { describe, expect, it } from 'vitest';

describe('monster patterns', () => {
  it.each([
    ['save by short name', SAVES.savingThrow, 'the target saves DEX'],
    ['save by full name', SAVES.savingThrow, 'a Wisdom saving throw'],
    ['difficulty formula', SAVES.dcFormula, 'DC 10 + Tier + CHA'],
    ['flat difficulty', SAVES.dcFlat, 'against DC 16'],
    ['automatic failure', SAVES.autoFail, 'automatically fails all saving throws'],
    ['stride', DISTANCE.feet, 'within [= 6 stride;ADJ =]'],
    ['reach', DISTANCE.reach, 'reach [= 2 stride =]'],
    ['named attack', MONSTER.namedAttack, 'makes a ranged attack'],
    ['deed cost', MONSTER.deedCost, '(Costs 2 Deeds)'],
    ['deed cost', MONSTER.deedCost, '(Recharge 6, Costs 2 Deeds)'],
    ['deed cost', MONSTER.deedCost, '(Legendary Deed, Costs 2)'],
    ['phase', MONSTER.phaseThreshold, 'Wounded (75%)'],
    ['slain', MONSTER.phaseSlain, 'Slain'],
    ['declare', MONSTER.declareResolve, '**Declare**: something'],
    ['targets', MONSTER.targets, 'two creatures'],
    ['spell slots', SPELLCASTING.slotCell, '1st level (4 slots)'],
    ['casting ability', SPELLCASTING.ability, 'casting ability is Wisdom'],
    ['recharge', ENRICHMENT.rechargeSuffix, 'Breath (Recharge 5–6)'],
    ['recharge', ENRICHMENT.rechargeSuffix, '(Recharge 6, Costs 2 Deeds)'],
    ['critical range', ENRICHMENT.critRange, 'critically hits on a roll of 19–20'],
    ['reaction', ENRICHMENT.reactionTrigger, 'uses its reaction'],
    ['concentration', CONCENTRATION, 'while it keeps concentration'],
  ])('reads the %s', (_name, pattern, text) => {
    expect(text).toMatch(pattern);
  });

  it('does not take an imposed save for a mention', () => {
    expect('it has advantage on ').toMatch(SAVES.notImposed);
    expect('it has advantage. The target ').not.toMatch(SAVES.notImposed);
  });

  it('lists the damage types, shapes and number words', () => {
    expect(DAMAGE_TYPES.size).toBe(13);
    expect(SHAPES).toContain('cone');
    expect(WORD_NUMBERS.three).toBe(3);
  });
});
