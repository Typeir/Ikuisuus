/**
 * @fileoverview Per-tier, read-against-today and migration cards of the spell-tier page.
 *
 * @module modules/labs-trees/presentation/components/spells/SpellCards
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { BarList } from '@/modules/labs/presentation/stopgaps/BarList';
import { Card, CardGrid } from '@/modules/labs/presentation/stopgaps/Card';
import { DefinitionList } from '@/modules/labs/presentation/stopgaps/DefinitionList';
import type { SpellPlace } from '../../../domain/spells/model';
import { TAGS, type SpellSummary } from '../../../domain/spells/table';
import type { SpellsCopy } from '../../copy/treesCopy';
import treesStyles from '../trees.module.scss';
import styles from './spells.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';

/**
 * Props of the spell cards.
 *
 * @property {SpellSummary} sum - Summary numbers.
 * @property {SpellPlace} place - Placement mode.
 * @property {string} tag - Selected migration tag, empty for none.
 * @property {(tag: string) => void} onTag - Toggles a migration tag.
 * @property {SpellsCopy} copy - Interface text.
 */
export interface SpellCardsProps {
  sum: SpellSummary;
  place: SpellPlace;
  tag: string;
  onTag: (tag: string) => void;
  copy: SpellsCopy;
}

/**
 * Renders the three summary cards.
 *
 * @param {SpellCardsProps} props - Summary, mode, tag and text.
 * @returns {React.ReactElement} Cards.
 */
export const SpellCards = ({
  sum,
  place,
  tag,
  onTag,
  copy,
}: SpellCardsProps): React.ReactElement => {
  const c = copy.card;
  return (
    <CardGrid>
      <Card>
        <h2 className={treesStyles.cardTitle}>{copy.perTier}</h2>
        <BarList
          rows={sum.perTier.map((b) => ({
            key: String(b.tier),
            label: (
              <>
                {copy.tier} {b.tier}{' '}
                <span className={prose.faint}>{b.levels}</span>
              </>
            ),
            width: b.width,
            value: b.n,
          }))}
        />
      </Card>
      <Card>
        <h2 className={treesStyles.cardTitle}>{copy.readAgainst}</h2>
        <DefinitionList>
          <dt>{c.spells}</dt>
          <dd>
            {sum.spells}, {c.plus} {sum.cantrips} {c.cantrips}
          </dd>
          <dt>{c.fit}</dt>
          <dd>{sum.fitLine}</dd>
          <dt>{c.side}</dt>
          <dd>
            {sum.sideChanged} {c.sideCount} ({sum.sideFewer} {c.fewer},{' '}
            {sum.sideMore} {c.more})
          </dd>
          <dt>{c.dropped}</dt>
          <dd>
            {sum.dropped}
            {place === 'drop' ? '' : c.switchHint}
          </dd>
          <dt>{c.capped}</dt>
          <dd className={treesStyles.zero}>{sum.capped}</dd>
          <dt>{c.up}</dt>
          <dd>{sum.up}</dd>
          <dt>{c.down}</dt>
          <dd>{sum.down}</dd>
          <dt>{c.big}</dt>
          <dd className={sum.big ? treesStyles.zero : undefined}>{sum.big}</dd>
          <dt>{c.high}</dt>
          <dd>{sum.highPlaced}</dd>
          <dt>{c.lists}</dt>
          <dd>{sum.listDoubts}</dd>
        </DefinitionList>
      </Card>
      <Card>
        <h2 className={treesStyles.cardTitle}>{copy.migration}</h2>
        <p className={styles.triage}>{copy.triage}</p>
        <div className={styles.tags}>
          {sum.tagCount.map(([t, n]) => (
            <button
              key={t}
              type='button'
              className={styles.tag}
              aria-pressed={tag === t}
              onClick={() => onTag(t)}>
              {TAGS[t]} {n}
            </button>
          ))}
        </div>
      </Card>
    </CardGrid>
  );
};
