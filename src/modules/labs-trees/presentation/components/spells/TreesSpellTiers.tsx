/**
 * @fileoverview Server entry of the spell-tier screen, reading the authored spells.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesSpellTiers
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { loadTreesCopy } from '../../../infrastructure/treesCopySource';
import { SpellWorkbench } from './SpellWorkbench';

/**
 * Renders the spell workbench over every authored spell.
 *
 * @returns {React.ReactElement} Spell-tier screen.
 */
export const TreesSpellTiers = (): React.ReactElement => (
  <SpellWorkbench
    spells={loadTreesCorpus().spells}
    copy={loadTreesCopy().spells}
  />
);
