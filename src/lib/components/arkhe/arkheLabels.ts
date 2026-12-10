/**
 * @fileoverview Reads Arkhé's label templates from the `arkhe` messages namespace.
 * @module lib/components/arkhe/arkheLabels
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ArkheLabels } from '@arkhe/react';
import type { AbstractIntlMessages } from 'next-intl';

/** Namespace that holds Arkhé's label templates. */
export const ARKHE_NAMESPACE = 'arkhe';

/**
 * Returns the `arkhe` namespace as label templates, or nothing when the locale has none.
 *
 * @param {AbstractIntlMessages} messages - Messages of the current locale.
 * @returns {Partial<ArkheLabels> | undefined} Templates, missing keys falling back to Arkhé's English.
 */
export function arkheLabels(
  messages: AbstractIntlMessages,
): Partial<ArkheLabels> | undefined {
  const namespace = messages[ARKHE_NAMESPACE];
  if (typeof namespace !== 'object') return undefined;
  return namespace as Partial<ArkheLabels>;
}
