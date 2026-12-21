/**
 * @fileoverview Components the economy atlas MDX pages use by name.
 *
 * @module modules/labs-economy/presentation/economyComponents
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { Breadcrumb } from '@/modules/labs/presentation/stopgaps/Breadcrumb';
import { Pager } from '@/modules/labs/presentation/stopgaps/Pager';
import { Gap, Heat, Nw, Pill, Tint, Tip, Usual } from './blocks/Inline';
import { Caption, Legend, Swatch } from './blocks/Keys';
import { AtlasCard, Cards, Kv, Rung, Rungs, Sources } from './blocks/Notes';
import { Bar, Bars, Part, Stack, StackRef, StackRow } from './charts/Bars';
import {
  Creature,
  CreatureSwarm,
  GradeBand,
  NotchRung,
  Notches,
  Ruler,
  Rulers,
} from './charts/Figures';
import { Fuzz, FuzzKey, FuzzLegend } from './charts/Fuzz';
import {
  Dumbbell,
  Ladder,
  LadderBand,
  LadderLine,
  Pair,
  Point,
  Scatter,
  ScatterRef,
  Series,
} from './charts/Lines';
import {
  Counter,
  Dot,
  MapMark,
  PriceMap,
  Strip,
  StripMark,
} from './charts/Strip';
import { AtlasBar, UnitChoice } from './controls/AtlasBar';
import { ColourBy, ColourChoice } from './controls/ColourBy';
import {
  CraftArmourMark,
  CraftArtMark,
  CraftAttributeMark,
  CraftBench,
  CraftChassisMark,
  CraftEnchantMark,
  CraftGemMark,
  CraftPurseMark,
  CraftRarityMark,
  CraftRungMark,
} from './craft/CraftBench';
import { ItemFilter, ItemOption, ItemSelect } from './items/ItemFilter';
import { ItemRow, ItemTable } from './items/ItemTable';
import { Money } from './money/Money';

/**
 * Economy atlas components by MDX name.
 *
 * @type {Record<string, unknown>}
 */
export const economyComponents: Record<string, unknown> = {
  AtlasBar,
  UnitChoice,
  Money,
  Crumbs: Breadcrumb,
  Pager,
  Sources,
  Kv,
  Cards,
  Card: AtlasCard,
  Rungs,
  Rung,
  Usual,
  Gap,
  Pill,
  Nw,
  Tint,
  Tip,
  Heat,
  Legend,
  Swatch,
  Caption,
  Bars,
  Bar,
  Stack,
  StackRow,
  StackRef,
  Part,
  Strip,
  StripMark,
  Dot,
  PriceMap,
  Counter,
  MapMark,
  Scatter,
  Series,
  Point,
  ScatterRef,
  Ladder,
  LadderLine,
  LadderBand,
  Dumbbell,
  Pair,
  Rulers,
  Ruler,
  Notches,
  NotchRung,
  CreatureSwarm,
  Creature,
  GradeBand,
  Fuzz,
  FuzzKey,
  FuzzLegend,
  ColourBy,
  ColourChoice,
  ItemFilter,
  ItemSelect,
  ItemOption,
  ItemTable,
  ItemRow,
  CraftBench,
  CraftChassis: CraftChassisMark,
  CraftArt: CraftArtMark,
  CraftAttribute: CraftAttributeMark,
  CraftArmour: CraftArmourMark,
  CraftRung: CraftRungMark,
  CraftEnchant: CraftEnchantMark,
  CraftGem: CraftGemMark,
  CraftPurse: CraftPurseMark,
  CraftRarity: CraftRarityMark,
};
