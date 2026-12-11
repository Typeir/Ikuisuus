/**
 * @fileoverview Overcast clause of a spell under a header that states its gate.
 *
 * @module modules/library/presentation/components/slots/spell/Overcast
 * @version 0.2.0
 * @author Typeir
 * @since 2026-09-04
 */

'use client';

import { slotLabelKey } from '@/modules/library/domain/slots';
import { useTranslations } from 'next-intl';
import React, { type ReactNode } from 'react';
import { cleanChildren } from '../utils/slotElements';
import styles from '../feature/slots.module.scss';

/**
 * Element names that make a value block content rather than a phrase.
 */
const BLOCK_TAGS = new Set([
  'p',
  'table',
  'ul',
  'ol',
  'blockquote',
  'pre',
  'div',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

/**
 * Whether a node list is a bare phrase that needs its own paragraph.
 *
 * @param {ReactNode[]} nodes - Cleaned children
 * @returns {boolean} True when the list holds text and no block element
 */
function isPhrase(nodes: ReactNode[]): boolean {
  const block = nodes.some(
    (node) =>
      React.isValidElement(node) &&
      typeof node.type === 'string' &&
      BLOCK_TAGS.has(node.type),
  );
  return !block && nodes.some((node) => typeof node === 'string');
}

/**
 * Label of an Overcast with its gates.
 *
 * @param {string} name - Slot label
 * @param {string} [at] - Slot level gate
 * @param {string} [per] - Step gate, already worded
 * @returns {string} Label such as `Overcast (5th+) (per +1)`
 */
function overcastLabel(name: string, at?: string, per?: string): string {
  return [name, ...[at, per].filter(Boolean).map((gate) => `(${gate})`)].join(
    ' ',
  );
}

/**
 * Overcast slot component.
 *
 * @param {object} props - Slot props
 * @param {string} [props.at] - Slot level this tier begins at, e.g. `5th+`
 * @param {string} [props.per] - Slot levels one step takes, e.g. `+1`
 * @param {ReactNode} [props.children] - Slot value or block content
 * @returns {JSX.Element} The clause under its header
 */
const Overcast: React.FC<{
  at?: string;
  per?: string;
  children?: ReactNode;
}> = ({ at, per, children }) => {
  const t = useTranslations('library');
  const nodes = cleanChildren(children);
  const label = overcastLabel(
    t(slotLabelKey('overcast')),
    at,
    per && t('overcast.per', { step: per }),
  );

  return (
    <section
      className={styles.tail}
      data-overcast
      data-overcast-at={at}
      data-overcast-per={per}
    >
      <p className={styles.overcastLabel} data-slot-label>
        {label}
      </p>
      {isPhrase(nodes) ? <p data-slot-value>{children}</p> : children}
    </section>
  );
};

Overcast.displayName = 'Overcast';

export default Overcast;
