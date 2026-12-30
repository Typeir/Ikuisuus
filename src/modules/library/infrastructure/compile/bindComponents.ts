/**
 * @fileoverview Gives the components of a compiled page what other files and the metadata know.
 *
 * @module modules/library/infrastructure/compile/bindComponents
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  resolveKeyword,
  type KeywordResolutions,
} from '@/lib/md/keywordResolution';
import { createElement, type ElementType, type ReactElement } from 'react';
import { aspectKeyOf, type AspectIndex } from './aspectKey';

/** Props of a component written in MDX. */
type MdxProps = Record<string, unknown>;

/**
 * What a page is bound to.
 *
 * @property {KeywordResolutions} resolutions - Keyword targets
 * @property {AspectIndex} [aspects] - Aspect index
 */
export interface PageBindings {
  resolutions: KeywordResolutions;
  aspects?: AspectIndex;
}

/**
 * Binds `Keyword` to its targets and `Aspects` to the index of the page.
 *
 * @param {Record<string, unknown>} components - Component registry
 * @param {PageBindings} bindings - Targets and index
 * @returns {Record<string, unknown>} Registry for this page
 */
export function bindComponents(
  components: Record<string, unknown>,
  { resolutions, aspects }: PageBindings,
): Record<string, unknown> {
  const Keyword = components.Keyword as ElementType | undefined;
  const Aspects = components.Aspects as ElementType | undefined;

  const BoundKeyword = (props: MdxProps): ReactElement =>
    createElement(Keyword as ElementType, {
      ...props,
      ...resolveKeyword(
        props as { term: string; namespace?: string },
        resolutions,
      ),
    });

  const BoundAspects = ({
    trail,
    ...props
  }: MdxProps): ReactElement | null => {
    const section =
      typeof trail === 'string'
        ? aspectKeyOf(String(props.section), trail, aspects)
        : props.section;
    return section && Aspects
      ? createElement(Aspects, { ...props, section })
      : null;
  };

  return {
    ...components,
    ...(Keyword ? { Keyword: BoundKeyword } : {}),
    Aspects: BoundAspects,
  };
}
