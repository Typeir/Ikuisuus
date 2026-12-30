/**
 * @fileoverview Prose elements shared by every labs page.
 *
 * @module modules/labs/presentation/prose/Prose
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { Disclosure } from '@arkhe/react';
import type { ReactNode } from 'react';
import { Callout } from '../stopgaps/Callout';
import styles from './prose.module.scss';

/**
 * Props of a prose element.
 *
 * @property {ReactNode} children - Element text.
 */
export interface ProseProps {
  children: ReactNode;
}

/**
 * Props of a callout that can carry a tag.
 *
 * @property {ReactNode} [tag] - Small caps tag before the text.
 * @property {ReactNode} children - Callout text.
 */
export interface TaggedProseProps {
  tag?: ReactNode;
  children: ReactNode;
}

/**
 * Opening paragraph of a page.
 *
 * @param {ProseProps} props - Paragraph text.
 * @returns {React.ReactElement} The paragraph.
 */
export const Lede = ({ children }: ProseProps): React.ReactElement => (
  <p className={styles.lede}>{children}</p>
);

/**
 * Small secondary paragraph.
 *
 * @param {ProseProps} props - Paragraph text.
 * @returns {React.ReactElement} The paragraph.
 */
export const Small = ({ children }: ProseProps): React.ReactElement => (
  <p className={styles.small}>{children}</p>
);

/**
 * Faint inline aside.
 *
 * @param {ProseProps} props - Aside text.
 * @returns {React.ReactElement} The span.
 */
export const Faint = ({ children }: ProseProps): React.ReactElement => (
  <span className={styles.faint}>{children}</span>
);

/**
 * Quotation from a source, with an optional `cite` child.
 *
 * @param {ProseProps} props - Quotation text.
 * @returns {React.ReactElement} The block quotation.
 */
export const Quote = ({ children }: ProseProps): React.ReactElement => (
  <blockquote className={styles.quote}>{children}</blockquote>
);

/**
 * Note that records a ruling of the owner.
 *
 * @param {TaggedProseProps} props - Tag and text.
 * @returns {React.ReactElement} The callout.
 */
export const Ruled = ({
  tag,
  children,
}: TaggedProseProps): React.ReactElement => (
  <Callout tone='ruled' tag={tag}>
    {children}
  </Callout>
);

/**
 * Note that records a proposal not yet ruled on.
 *
 * @param {TaggedProseProps} props - Tag and text.
 * @returns {React.ReactElement} The callout.
 */
export const Proposed = ({
  tag,
  children,
}: TaggedProseProps): React.ReactElement => (
  <Callout tone='draft' tag={tag}>
    {children}
  </Callout>
);

/**
 * Warning note.
 *
 * @param {ProseProps} props - Note text.
 * @returns {React.ReactElement} The callout.
 */
export const Flag = ({ children }: ProseProps): React.ReactElement => (
  <Callout tone='flag'>{children}</Callout>
);

/**
 * Plain side note.
 *
 * @param {ProseProps} props - Note text.
 * @returns {React.ReactElement} The callout.
 */
export const Note = ({ children }: ProseProps): React.ReactElement => (
  <Callout tone='note'>{children}</Callout>
);

/**
 * Prose elements by their MDX name, with the disclosure of Arkhé.
 *
 * @type {Record<string, unknown>}
 */
export const proseComponents: Record<string, unknown> = {
  Lede,
  Small,
  Faint,
  Quote,
  Ruled,
  Proposed,
  Flag,
  Note,
  Disclosure,
};
