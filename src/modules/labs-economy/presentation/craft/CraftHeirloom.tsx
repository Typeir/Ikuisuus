/**
 * @fileoverview A crafted item drawn with the heirloom card of the library, and its MDX source.
 *
 * @module modules/labs-economy/presentation/craft/CraftHeirloom
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

'use client';

import Feature, {
  Trait,
} from '@/modules/library/presentation/components/slots/feature/Feature';
import Attributes from '@/modules/library/presentation/components/slots/item/Attributes';
import Heirloom from '@/modules/library/presentation/components/slots/item/Heirloom';
import {
  heirloomMdx,
  type CraftHeirloom as CraftHeirloomParts,
} from '../../domain/craft/heirloom';
import { Money } from '../money/Money';
import styles from './craft.module.scss';

/**
 * Props of the heirloom card.
 *
 * @property {CraftHeirloomParts} heirloom - Heirloom parts of the item.
 * @property {number} gp - Shop price in gp.
 */
export interface CraftHeirloomProps {
  heirloom: CraftHeirloomParts;
  gp: number;
}

/**
 * Renders the item as an heirloom page, with its shop price and its MDX source.
 *
 * @param {CraftHeirloomProps} props - Heirloom parts and price.
 * @returns {React.ReactElement} Card.
 */
export const CraftHeirloom = ({
  heirloom: h,
  gp,
}: CraftHeirloomProps): React.ReactElement => (
  <div className={styles.heirloom}>
    <h3 className={styles.name}>
      {h.title}, <Money gp={gp} sector='magic' />
    </h3>
    <Heirloom {...Object.fromEntries(h.slots)}>
      <Attributes />
      {h.traits.map(([name, text]) => (
        <Trait key={name}>
          <h4>{name}</h4>
          <p>{text}</p>
        </Trait>
      ))}
      {h.features.map(([name, text]) => (
        <Feature key={name}>
          <h4>{name}</h4>
          <p>{text}</p>
        </Feature>
      ))}
    </Heirloom>
    <details>
      <summary>MDX source</summary>
      <pre className={styles.source}>{heirloomMdx(h)}</pre>
    </details>
  </div>
);
