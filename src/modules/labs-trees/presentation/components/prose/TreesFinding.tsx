/**
 * @fileoverview Counted value or list the Findings prose quotes from the corpus.
 *
 * @module modules/labs-trees/presentation/components/prose/TreesFinding
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { Fragment, type ReactNode } from 'react';

import { Link } from '@/i18n/navigation';
import {
  findingsView,
  type VocationLink,
} from '../../../domain/trees/findings';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { treesHref } from '../../treesHref';

/**
 * Finding a placeholder stands for.
 *
 * @typedef {string} FindingKey
 */
export type FindingKey =
  | 'oneBuildCount'
  | 'manyBuildsCount'
  | 'manyBuilds'
  | 'shortCount'
  | 'shortTrees'
  | 'anyTree'
  | 'looseCapstones'
  | 'capstones'
  | 'chained'
  | 'extendedAssault'
  | 'beyondPicks';

/**
 * Props of a finding.
 *
 * @property {FindingKey} of - Finding to render.
 * @property {string} [vocation] - Vocation slug for `anyTree`.
 * @property {string} [none] - Text for `beyondPicks` when no feature is beyond the picks.
 * @property {ReactNode} [children] - Text after the `beyondPicks` list.
 */
export interface TreesFindingProps {
  of: FindingKey;
  vocation?: string;
  none?: string;
  children?: ReactNode;
}

/**
 * Joins nodes with a comma and a space.
 *
 * @function joinNodes
 * @param {readonly ReactNode[]} nodes - Nodes.
 * @returns {ReactNode[]} Nodes with separators.
 */
function joinNodes(nodes: readonly ReactNode[]): ReactNode[] {
  return nodes.map((n, i) => (
    <Fragment key={i}>
      {i ? ', ' : ''}
      {n}
    </Fragment>
  ));
}

/**
 * Renders a link to a vocation page.
 *
 * @function vocationLink
 * @param {VocationLink} l - Vocation and label.
 * @returns {ReactNode} Link.
 */
function vocationLink(l: VocationLink): ReactNode {
  return <Link href={treesHref(l.slug)}>{l.name}</Link>;
}

/**
 * Renders one counted value or list of the Findings page.
 *
 * @param {TreesFindingProps} props - Finding, vocation and texts.
 * @returns {React.ReactElement} Value text or list.
 */
export const TreesFinding = ({
  of,
  vocation,
  none,
  children,
}: TreesFindingProps): React.ReactElement => {
  const corpus = loadTreesCorpus();
  const f = findingsView(corpus.vocations);
  const anyTree = (): string =>
    corpus.vocations
      .find((v) => v.slug === vocation)
      ?.stats.cross.toLocaleString('en') ?? '';
  const values: Record<FindingKey, () => ReactNode> = {
    oneBuildCount: () => f.one.length,
    manyBuildsCount: () => f.many.length,
    manyBuilds: () => f.many.join(', '),
    shortCount: () => f.stuck.length,
    shortTrees: () => (
      <ul>
        {f.stuck.map((s) => (
          <li key={`${s.slug}:${s.label}`}>
            {vocationLink(s)}: {s.label}
          </li>
        ))}
      </ul>
    ),
    anyTree,
    looseCapstones: () => f.capsFree,
    capstones: () => f.capsTotal,
    chained: () => joinNodes(f.chained.map(vocationLink)),
    extendedAssault: () =>
      joinNodes(
        f.extendedAssault.map((l) => (
          <Fragment key={l.slug}>
            {vocationLink(l)} ({l.label})
          </Fragment>
        )),
      ),
    beyondPicks: () => (
      <p>
        {f.excluded.length ? (
          <>
            {f.excluded.join(', ')} {children}
          </>
        ) : (
          none
        )}
      </p>
    ),
  };
  return <>{values[of]()}</>;
};
