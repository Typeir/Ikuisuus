/**
 * @fileoverview Page frame of the labs trees pages with the page rail and the snapshot footer.
 *
 * @module modules/labs-trees/presentation/components/frame/TreesFrame
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';

import { Link } from '@/i18n/navigation';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { OVERVIEW_PAGE, treesHref } from '../../treesHref';
import styles from '../trees.module.scss';

/**
 * Props of the trees frame.
 *
 * @property {string} page - Page key the rail marks as current.
 * @property {ReactNode} children - Page body.
 */
export interface TreesFrameProps {
  page: string;
  children?: ReactNode;
}

/**
 * Rail entries above the vocations, as page key and label.
 *
 * @constant RAIL_PAGES
 * @type {ReadonlyArray<readonly [string, string]>}
 */
const RAIL_PAGES: ReadonlyArray<readonly [string, string]> = [
  [OVERVIEW_PAGE, 'Overview'],
  ['findings', 'Findings'],
  ['aspects', 'Aspects'],
];

/**
 * Renders the rail, the page body and the snapshot footer.
 *
 * @param {TreesFrameProps} props - Current page and body.
 * @returns {React.ReactElement} Frame.
 */
export const TreesFrame = ({
  page,
  children,
}: TreesFrameProps): React.ReactElement => {
  const corpus = loadTreesCorpus();
  const current = (key: string): 'page' | undefined =>
    key === page ? 'page' : undefined;
  const spellCount = corpus.spells.filter((s) => s.level >= 1).length;
  return (
    <>
      <div className={styles.frame}>
        <nav className={styles.rail} aria-label='Vocations'>
          <ol>
            {RAIL_PAGES.map(([key, label]) => (
              <li key={key}>
                <Link href={treesHref(key)} aria-current={current(key)}>
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={treesHref('spells')} aria-current={current('spells')}>
                Spell tiers<span className={styles.count}>{spellCount}</span>
              </Link>
            </li>
            <li className={styles.gap} />
            {corpus.vocations.map((v) => {
              const n = v.specs.reduce((a, s) => a + s.talents.length, 0);
              return (
                <li key={v.slug}>
                  <Link href={treesHref(v.slug)} aria-current={current(v.slug)}>
                    {v.name}
                    <span className={styles.count}>
                      {v.specs.length ? `${n} talents` : 'no trees'}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
        <div className={styles.main}>{children}</div>
      </div>
      <footer className={styles.foot}>{corpus.footer}</footer>
    </>
  );
};
