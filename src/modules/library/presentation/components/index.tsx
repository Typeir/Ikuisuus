/**
 * @fileoverview Centralized export of MDX components and utilities.
 * @module src/modules/library/presentation/components/index
 * @author Typeir
 * @version 1.0.0
 * @since 2026-01-17
 */
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';

import { useHashNavigation } from '@/modules/library/application/hooks/useHashNavigation';
import tbl from '@/styles/tables.module.scss';
import {
    FeatTable,
    FilteredSpellTable,
    HeirloomTable,
    LethalityTable,
    MaterialTable,
    MonsterTable,
    SpellTable,
    TrinketTable,
} from '@/modules/metadata-tables/presentation';
import type { PropsWithChildren } from 'react';
import Aspects from './Aspects';
import Aspect from './Aspects/Aspect';
import BlendedImage from './BlendedImage';
import ClearFloats from './ClearFloats';
import Collapsible from './Collapsible';
import DiceRoll from './DiceRoll';
import Draft from './Draft';
import FlexRenderer from './FlexRenderer';
import FloatedContainer from './FloatedContainer';
import { HashNavigationProvider } from './HashNavigationProvider';
import { H1, H2, H3, H4, H5, H6 } from './Heading';
import HorizontalSplit from './HorizontalSplit';
import Keyword from './Keyword';
import Meta from './Meta';
import ParallaxBackdrop from './ParallaxBackdrop';
import { SectionTrack } from './SectionTrack';
import { slotComponents } from './slots';
import Tooltip from './Tooltip';
import Unit from './Unit';
import UnitSwitcher from './UnitSwitcher';

/** Components an MDX page may use by name. */
export const components = {
  ...slotComponents,
  Aspect,
  Aspects,
  BlendedImage,
  Collapsible,
  DiceRoll,
  Draft,
  Keyword,
  Unit,
  UnitSwitcher,
  FlexRenderer,
  Meta,
  MonsterTable,
  LethalityTable,
  HeirloomTable,
  FeatTable,
  FilteredSpellTable,
  SpellTable,
  TrinketTable,
  HorizontalSplit,
  FloatedContainer,
  ClearFloats,
  ParallaxBackdrop,
  SectionTrack,
  Tooltip,
  Image: (props: React.ComponentProps<typeof Image>) => (
    <Image
      {...props}
      width={600}
      height={600}
      alt={props.alt || ''}
      title={props.title ?? props.alt ?? undefined}
    />
  ),
  a: ({ href, title, children, ...props }: React.ComponentProps<'a'>) => {
    const childText = typeof children === 'string' ? children : undefined;
    return (
      <Link
        href={href ?? '#'}
        title={title ?? childText}
        {...(props as object)}>
        {children}
      </Link>
    );
  },
  h1: H1,
  h2: H2,
  h3: H3,
  h4: H4,
  h5: H5,
  h6: H6,
  table: ({ children }: PropsWithChildren<{}>) => (
    <div className={tbl.scroll}>
      <table>{children}</table>
    </div>
  ),
};

/**
 * Spread copy of `components` as the default export.
 */
const enrichedComponents = {
  ...components,
};

export default enrichedComponents;
export { HashNavigationProvider, SectionTrack, useHashNavigation };

