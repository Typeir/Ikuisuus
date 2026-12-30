/**
 * @fileoverview Correct form of each sentence template.
 *
 * @module scripts/metadata/consistency/templates
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { RuleName } from '@/lib/rules-grammar';

/** Form of the sentence each grammar rule reads. */
export const TEMPLATES: Readonly<Record<RuleName, string>> = {
  save: '{Targets} save {STAT} [against {DC}], halving {damage} | or {effect}',
  failing: 'Failing targets {effect}',
  saving: 'Saving targets {effect}',
  resist: 'They can [# kw:resist #] {STAT}',
  adjustment: '{Targets} gain a bonus | penalty {dice} to {rolls}',
  sway: 'When targets {outcome} on {roll}, you can sway or chance {effect}',
  briefly: '{effect} [# kw:briefly #]',
  overcast: '{Something} gains | increases by {value}',
};
