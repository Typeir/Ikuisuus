/**
 * @fileoverview Page frame of the labs trees pages with the snapshot footer.
 *
 * @module modules/labs-trees/presentation/components/frame/TreesFrame
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';

import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import styles from '../trees.module.scss';

/**
 * Props of the trees frame.
 *
 * @property {ReactNode} children - Page body.
 */
export interface TreesFrameProps {
  children?: ReactNode;
}

/**
 * Renders the page body and the snapshot footer.
 *
 * @param {TreesFrameProps} props - Body.
 * @returns {React.ReactElement} Frame.
 */
export const TreesFrame = ({
  children,
}: TreesFrameProps): React.ReactElement => (
  <>
    <div className={styles.main}>{children}</div>
    <footer className={styles.foot}>{loadTreesCorpus().footer}</footer>
  </>
);
