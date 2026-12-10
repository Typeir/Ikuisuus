/**
 * @fileoverview Server body of a labs vocation page, from the authored vocation element.
 *
 * @module modules/labs-trees/presentation/components/vocation/TreeVocation
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { BarList } from '@/modules/labs/presentation/stopgaps/BarList';
import { Callout } from '@/modules/labs/presentation/stopgaps/Callout';
import { Card, CardGrid } from '@/modules/labs/presentation/stopgaps/Card';
import { talentOwners } from '../../../domain/trees/model';
import { draftCostTable } from '../../../domain/trees/points';
import {
  damageBars,
  formBars,
  vocationFlags,
  vocationHeader,
} from '../../../domain/trees/vocation';
import type { Vocation } from '../../../domain/types';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { loadTreesCopy } from '../../../infrastructure/treesCopySource';
import { stratumColour } from '../../strata';
import treesStyles from '../trees.module.scss';
import styles from './vocation.module.scss';
import { VocationWorkbench } from './VocationWorkbench';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';
import { Lede } from '@/modules/labs/presentation/prose/Prose';

/**
 * Props of the vocation body.
 *
 * @property {string} slug - Vocation slug.
 */
export interface TreeVocationProps {
  slug: string;
}

/**
 * Renders the lede of a vocation without trees.
 *
 * @param {{v: Vocation}} props - Vocation.
 * @returns {React.ReactElement} Header.
 */
const NoTrees = ({ v }: { v: Vocation }): React.ReactElement => (
  <header className={styles.header}>
    <h1>{v.name}</h1>
    <Lede>
      The Shaman lists its {v.specLabel} at levels {v.listedLevels.join(', ')},
      but there are no specialisation files yet, so there are no trees to draw.
    </Lede>
  </header>
);

/**
 * Renders the flag callouts of a vocation.
 *
 * @param {{v: Vocation}} props - Vocation.
 * @returns {React.ReactElement} Flags.
 */
const Flags = ({ v }: { v: Vocation }): React.ReactElement => {
  const f = vocationFlags(v);
  return (
    <>
      {f.stuck.length ? (
        <Callout tone='flag'>
          <strong>Can&apos;t fill their own picks:</strong> {f.stuck.join(', ')}
          . They hand out fewer features at some level than the vocation&apos;s
          median, so they need a free pick or a borrowed talent.
        </Callout>
      ) : null}
      {f.extendedAssault.length ? (
        <Callout tone='flag'>
          <strong>Extended Assault is a talent here</strong> (
          {f.extendedAssault.join(', ')}). With trees open, anyone in the
          vocation can take it.
        </Callout>
      ) : null}
      {f.excluded.length ? (
        <Callout tone='flag'>
          <strong>Beyond the last pick level:</strong> {f.excluded.join(', ')}.
        </Callout>
      ) : null}
      {f.standaloneCaps.length ? (
        <Callout tone='note'>
          Last-level talents with no prerequisite, which can be borrowed on
          their own: {f.standaloneCaps.join(', ')}.
        </Callout>
      ) : null}
    </>
  );
};

/**
 * Renders the header, the three summary cards, the flags and the workbench of a vocation.
 *
 * @param {TreeVocationProps} props - Vocation slug.
 * @returns {React.ReactElement | null} Vocation body, or null for an unknown slug.
 */
export const TreeVocation = ({
  slug,
}: TreeVocationProps): React.ReactElement | null => {
  const corpus = loadTreesCorpus();
  const v = corpus.vocations.find((x) => x.slug === slug);
  if (!v) return null;
  if (!v.specs.length) return <NoTrees v={v} />;
  const h = vocationHeader(v);
  const damage = damageBars(v);
  const forms = formBars(v);
  return (
    <>
      <header className={styles.header}>
        <h1>{h.name}</h1>
        <Lede>
          {h.trees} {h.treeWord}, {h.talents} talents, {h.picks} picks (levels{' '}
          {h.pickLevels}). With every tree open: {h.cross} distinct builds.
        </Lede>
      </header>
      <CardGrid>
        <Card>
          <h2 className={treesStyles.cardTitle}>Aspect candidates</h2>
          {v.aspects.length ? (
            v.aspects.map((a) => (
              <Callout key={a.group + a.why} tone='draft' tag='Claude'>
                <span className={treesStyles.pill}>{a.group}</span> {a.why}
              </Callout>
            ))
          ) : (
            <p className={prose.faint}>No candidate yet.</p>
          )}
        </Card>
        <Card>
          <h2 className={treesStyles.cardTitle}>Damage in its talents</h2>
          {damage.length ? (
            <BarList
              rows={damage.map((b) => ({
                key: b.key,
                label: (
                  <>
                    {b.key} <span className={prose.faint}>{b.stratum}</span>
                  </>
                ),
                width: b.width,
                value: b.n,
                colour: stratumColour(b.stratum),
              }))}
            />
          ) : (
            <p className={prose.faint}>
              No typed damage in the specialisation features.
            </p>
          )}
        </Card>
        <Card>
          <h2 className={treesStyles.cardTitle}>
            Its spell list by form
            {v.spellCount ? ` (${v.spellCount} spells)` : ''}
          </h2>
          {forms ? (
            <BarList
              rows={forms.map((b) => ({
                key: b.key,
                label: b.key,
                width: b.width,
                value: b.n,
              }))}
            />
          ) : (
            <p className={prose.faint}>No spell list.</p>
          )}
        </Card>
      </CardGrid>
      <Flags v={v} />
      <VocationWorkbench
        vocation={v}
        draft={draftCostTable(corpus.vocations)}
        owners={talentOwners(corpus.vocations)}
        copy={loadTreesCopy().vocation}
      />
    </>
  );
};
