/**
 * @fileoverview Inline number the spell-tier prose quotes from the spell maths.
 *
 * @module modules/labs-trees/presentation/components/prose/TreesSpellConstant
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { PER_CHAR_LEVEL, sideMean } from '../../../domain/spells/model';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';

/**
 * Props of a spell constant.
 *
 * @property {'sideMean' | 'perCharLevel'} name - Mean side-effect change, or cast growth per character level.
 */
export interface TreesSpellConstantProps {
  name: 'sideMean' | 'perCharLevel';
}

/**
 * Renders the mean side-effect change to one decimal, or the hard-coded cast growth.
 *
 * @param {TreesSpellConstantProps} props - Constant name.
 * @returns {React.ReactElement} Number text.
 */
export const TreesSpellConstant = ({
  name,
}: TreesSpellConstantProps): React.ReactElement => (
  <>
    {name === 'sideMean'
      ? sideMean(loadTreesCorpus().spells).toFixed(1)
      : String(PER_CHAR_LEVEL)}
  </>
);
