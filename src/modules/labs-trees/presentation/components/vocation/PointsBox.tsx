/**
 * @fileoverview Budget, own-path and build cards of a vocation page in the points model.
 *
 * @module modules/labs-trees/presentation/components/vocation/PointsBox
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Fragment } from 'react';
import { Callout } from '@/modules/labs/presentation/stopgaps/Callout';
import { Card, CardGrid } from '@/modules/labs/presentation/stopgaps/Card';
import { DefinitionList } from '@/modules/labs/presentation/stopgaps/DefinitionList';
import type { PointsBoxView } from '../../../domain/trees/vocation';
import type { VocationCopy } from '../../copy/treesCopy';
import styles from '../trees.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';

/**
 * Props of the points box.
 *
 * @property {PointsBoxView} box - Box numbers.
 * @property {VocationCopy} copy - Interface text.
 */
export interface PointsBoxProps {
  box: PointsBoxView;
  copy: VocationCopy;
}

/**
 * Renders the draft note, the three cards and the nerfed flag.
 *
 * @param {PointsBoxProps} props - Box numbers and text.
 * @returns {React.ReactElement} Points box.
 */
export const PointsBox = ({
  box,
  copy,
}: PointsBoxProps): React.ReactElement => (
  <>
    <Callout tone='draft' tag={copy.claude}>
      {copy.pointsNote}
      {copy.budgetWhy[box.budgetMode]}.
    </Callout>
    <CardGrid>
      <Card>
        <h2 className={styles.cardTitle}>{copy.budget}</h2>
        <DefinitionList>
          {box.levels.map((l) => (
            <Fragment key={l.level}>
              <dt>
                {copy.level} {l.level}
              </dt>
              <dd>+{l.gain}</dd>
            </Fragment>
          ))}
          <dt>
            <strong>{copy.total}</strong>
          </dt>
          <dd>
            <strong>{box.total}</strong>
          </dd>
        </DefinitionList>
      </Card>
      <Card>
        <h2 className={styles.cardTitle}>{copy.ownPath}</h2>
        {box.fits.map((f) => (
          <div key={f.name} className={prose.small}>
            {f.name}:{' '}
            {f.fit.short > 0 ? (
              <span className={styles.zero}>{f.label}</span>
            ) : (
              f.label
            )}
          </div>
        ))}
      </Card>
      <Card>
        <h2 className={styles.cardTitle}>{copy.buildsWithPoints}</h2>
        <DefinitionList>
          <dt>{copy.anyTree}</dt>
          <dd>{box.anyTree}</dd>
          {copy.tiers.map((t, i) => (
            <Fragment key={t}>
              <dt>{t}</dt>
              <dd>{box.tiers[i]}</dd>
            </Fragment>
          ))}
        </DefinitionList>
      </Card>
    </CardGrid>
    {box.nerfed.length ? (
      <Callout tone='flag'>
        <strong>{copy.nerfed}</strong> {box.nerfed.join(', ')}
        {copy.nerfedTail}
      </Callout>
    ) : null}
  </>
);
