/**
 * @fileoverview Builds the terms of the prose grammar from the shared data.
 *
 * @module scripts/metadata/golden/vocabulary
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { GrammarVocabulary } from '@/lib/rules-grammar';
import { GameData } from '../gameData';
import type { SharedData } from '../sharedData';

/** Vocabulary built for each shared data object. */
const built = new WeakMap<SharedData, GrammarVocabulary>();

/**
 * Terms the grammar reads.
 *
 * @param {SharedData} sharedData - Shared data
 * @returns {GrammarVocabulary} Stats, damage types and conditions
 */
export function grammarVocabulary(sharedData: SharedData): GrammarVocabulary {
  const known = built.get(sharedData);
  if (known) return known;
  const vocabulary: GrammarVocabulary = {
    stats: Object.fromEntries(
      GameData.getAbilities(sharedData).flatMap(({ short, long }) => [
        [short.toLowerCase(), short.toLowerCase()],
        [long.toLowerCase(), short.toLowerCase()],
      ]),
    ),
    damageTypes: GameData.getDamageTypes(sharedData).map((type) =>
      type.toLowerCase(),
    ),
    conditions: GameData.getConditions(sharedData).map((name) =>
      name.toLowerCase(),
    ),
  };
  built.set(sharedData, vocabulary);
  return vocabulary;
}
