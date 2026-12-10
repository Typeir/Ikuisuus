/**
 * @fileoverview One talent tree with its column heads, prerequisite lines and nodes.
 *
 * @module modules/labs-trees/presentation/components/vocation/TalentTree
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Tooltip } from '@arkhe/react';

import {
  costTitle,
  fitText,
  type TreeNodeView,
  type TreeSectionView,
} from '../../../domain/trees/treeView';
import type { TooltipView } from '../../../domain/trees/vocation';
import type { VocationCopy } from '../../copy/treesCopy';
import { stratumColour } from '../../strata';
import treesStyles from '../trees.module.scss';
import styles from './vocation.module.scss';

/**
 * Props of a talent tree.
 *
 * @property {TreeSectionView} section - Tree view model.
 * @property {(id: string) => TooltipView | null} tooltip - Tooltip of a node.
 * @property {(id: string) => void} onTake - Called when an open node is clicked.
 * @property {VocationCopy} copy - Interface text.
 */
export interface TalentTreeProps {
  section: TreeSectionView;
  tooltip: (id: string) => TooltipView | null;
  onTake: (id: string) => void;
  copy: VocationCopy;
}

/**
 * Returns the module classes of a space-separated artifact class list.
 *
 * @function classesOf
 * @param {string} cls - Artifact classes.
 * @returns {string} Module classes.
 */
function classesOf(cls: string): string {
  return cls
    .split(' ')
    .filter(Boolean)
    .map((c) => styles[c])
    .join(' ');
}

/**
 * Renders the tooltip body of a node.
 *
 * @param {{ tip: TooltipView | null }} props - Tooltip parts.
 * @returns {React.ReactElement | null} Tooltip body.
 */
const TipBody = ({
  tip,
}: {
  tip: TooltipView | null;
}): React.ReactElement | null =>
  tip ? (
    <span className={styles.tip}>
      <b>{tip.name}</b>
      {tip.detail}
      {tip.costLine ? (
        <>
          <br />
          {tip.costLine}
        </>
      ) : null}
      {tip.quote ? (
        <>
          <br />
          <q>{tip.quote}</q>
        </>
      ) : null}
    </span>
  ) : null;

/**
 * Renders one node and takes its talent on click when it is open.
 *
 * @param {{ node: TreeNodeView, tip: TooltipView | null, onTake: (id: string) => void }} props - Node, tooltip and action.
 * @returns {React.ReactElement} Node.
 */
const TreeNode = ({
  node,
  tip,
  onTake,
}: {
  node: TreeNodeView;
  tip: TooltipView | null;
  onTake: (id: string) => void;
}): React.ReactElement => {
  const open = node.state.cls === 'open';
  const take = (): void => {
    if (open) onTake(node.id);
  };
  return (
    <div
      className={`${styles.node} ${classesOf(node.state.cls)} ${node.root ? styles.root : ''}`}
      style={{ left: node.x, top: node.y }}
      data-id={node.id}
      onClick={take}>
      <Tooltip content={<TipBody tip={tip} />}>
        {node.dots.length ? (
          <span className={styles.dm}>
            {node.dots.map((d) => (
              <i
                key={d.type}
                style={{ background: stratumColour(d.stratum) }}
                title={d.type}
              />
            ))}
          </span>
        ) : null}
        {node.cost === null ? null : (
          <span
            className={`${styles.cost} ${node.cost === 3 ? styles.c3 : ''}`}
            title={costTitle(node.cost)}>
            {node.cost}
          </span>
        )}
        <span className={styles.nm}>{node.name}</span>
        <span className={styles.st}>{node.state.text}</span>
      </Tooltip>
    </div>
  );
};

/**
 * Renders the meta line of a tree, marking a short own path.
 *
 * @param {{ section: TreeSectionView }} props - Tree view model.
 * @returns {React.ReactElement} Meta line.
 */
const MetaLine = ({
  section,
}: {
  section: TreeSectionView;
}): React.ReactElement => {
  const { text, short, fit } = section.meta;
  if (!short || !fit) return <span className={styles.meta}>{text}</span>;
  const part = fitText(fit);
  const at = text.indexOf(part);
  return (
    <span className={styles.meta}>
      {text.slice(0, at)}
      <span className={treesStyles.zero}>{part}</span>
      {text.slice(at + part.length)}
    </span>
  );
};

/**
 * Renders a tree section with its meta line, granted features, lines and nodes.
 *
 * @param {TalentTreeProps} props - Tree, tooltips and action.
 * @returns {React.ReactElement} Tree section.
 */
export const TalentTree = ({
  section,
  tooltip,
  onTake,
  copy,
}: TalentTreeProps): React.ReactElement => (
  <section className={styles.treeSec} id={`tree-${section.slug}`}>
    <header>
      <h3>{section.name}</h3>
      <MetaLine section={section} />
    </header>
    {section.autos.length ? (
      <div className={styles.autos}>
        {copy.granted} {section.autos.join(', ')}
      </div>
    ) : null}
    <div className={styles.treeWrap}>
      <div
        className={styles.tree}
        style={{ width: section.W, height: section.H }}>
        {section.heads.map((h) => (
          <div
            key={h.left}
            className={styles.colhead}
            style={{ left: h.left, width: h.width }}>
            {h.label}
          </div>
        ))}
        <svg width={section.W} height={section.H} aria-hidden='true'>
          {section.edges.map((e) => (
            <path
              key={`${e.from}>${e.to}:${e.kind}`}
              d={e.d}
              className={classesOf(e.cls)}
            />
          ))}
        </svg>
        {section.nodes.map((n) => (
          <TreeNode key={n.id} node={n} tip={tooltip(n.id)} onTake={onTake} />
        ))}
      </div>
    </div>
  </section>
);
