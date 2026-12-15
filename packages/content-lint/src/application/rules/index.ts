/**
 * @fileoverview The rule set, in the order findings are produced.
 * @module application/rules/index
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Rule } from '../../domain/rule.ts';
import { diceDamageType } from './diceDamageType.ts';
import { diceMalformed } from './diceMalformed.ts';
import { frontmatterKeyword } from './frontmatterKeyword.ts';
import { keywordBareTerm } from './keywordBareTerm.ts';
import { keywordMalformed } from './keywordMalformed.ts';
import { keywordTargetsTitle } from './keywordTargetsTitle.ts';
import { keywordUnresolved } from './keywordUnresolved.ts';
import { keywordUppercase } from './keywordUppercase.ts';
import { linkDead } from './linkDead.ts';
import { linkDeadAnchor } from './linkDeadAnchor.ts';
import { linkLongForm } from './linkLongForm.ts';
import { linkToKeyword } from './linkToKeyword.ts';
import { spellDivider } from './spellDivider.ts';
import { spellFeatureShape } from './spellFeatureShape.ts';
import { spellOvercastAttributes } from './spellOvercastAttributes.ts';
import { spellOvercastClause } from './spellOvercastClause.ts';
import { spellOvercastGateInProse } from './spellOvercastGateInProse.ts';
import { spellOvercastShape } from './spellOvercastShape.ts';
import { tokenUnterminated } from './tokenUnterminated.ts';
import { unitMalformed } from './unitMalformed.ts';

/** Every rule the linter runs. */
export const RULES: readonly Rule[] = [
  tokenUnterminated,
  keywordMalformed,
  keywordUnresolved,
  keywordUppercase,
  keywordTargetsTitle,
  diceMalformed,
  diceDamageType,
  unitMalformed,
  spellOvercastShape,
  spellOvercastAttributes,
  spellOvercastGateInProse,
  spellOvercastClause,
  spellFeatureShape,
  spellDivider,
  linkDead,
  linkDeadAnchor,
  linkLongForm,
  linkToKeyword,
  keywordBareTerm,
  frontmatterKeyword,
];
