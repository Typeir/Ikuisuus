/**
 * @fileoverview Types for the labs talent-tree and spell-tier page data.
 *
 * @module modules/labs-trees/domain/types
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Damage type to hit count, keyed by damage type name.
 *
 * @typedef {Record<string, number>} DamageCounts
 */
export type DamageCounts = Record<string, number>;

/**
 * Feature granted automatically or placed beyond the last pick level.
 *
 * @interface Feature
 * @property {string} id - Talent identifier in `spec--name` form.
 * @property {string} name - Feature name.
 * @property {string} spec - Specialisation name.
 * @property {number} level - Character level of the feature.
 * @property {string} first - First sentence of the feature text.
 * @property {DamageCounts} damage - Damage types the feature deals.
 */
export interface Feature {
  id: string;
  name: string;
  spec: string;
  level: number;
  first: string;
  damage: DamageCounts;
}

/**
 * Pickable talent of a specialisation tree.
 *
 * @interface Talent
 * @property {string[]} hard - Enforced prerequisite talent ids.
 * @property {string[]} soft - Unenforced prerequisite talent ids.
 * @property {string[]} ruled - Prerequisite ids that are ruled.
 * @property {number} cost - Draft point cost.
 * @property {string} costWhy - Reason for the draft cost.
 */
export interface Talent extends Feature {
  hard: string[];
  soft: string[];
  ruled: string[];
  cost: number;
  costWhy: string;
}

/**
 * Distinct build counts of one tree in the pick model.
 *
 * @interface SpecBuilds
 * @property {number} own - Builds from this tree alone.
 * @property {number} ownFree - Builds from this tree with free picks.
 */
export interface SpecBuilds {
  own: number;
  ownFree: number;
}

/**
 * Specialisation tree with its talents.
 *
 * @interface Spec
 * @property {string} name - Specialisation name.
 * @property {string} slug - Specialisation slug.
 * @property {TTalent[]} talents - Pickable talents.
 * @property {TFeature[]} auto - Features granted automatically.
 * @property {SpecBuilds} builds - Precomputed build counts.
 */
export interface Spec<TTalent = Talent, TFeature = Feature> {
  name: string;
  slug: string;
  talents: TTalent[];
  auto: TFeature[];
  builds: SpecBuilds;
}

/**
 * Aspect candidate of a vocation.
 *
 * @interface Aspect
 * @property {string} group - Aspect group name.
 * @property {string} why - Evidence for the candidate.
 */
export interface Aspect {
  group: string;
  why: string;
}

/**
 * Casting style of a vocation, or null for none.
 *
 * @typedef {'full' | 'half' | 'points' | 'pact' | null} Casting
 */
export type Casting = 'full' | 'half' | 'points' | 'pact' | null;

/**
 * Vocation with its specialisation trees and summary counts.
 *
 * @interface Vocation
 * @property {string} slug - Vocation slug.
 * @property {string} name - Vocation name.
 * @property {Casting} casting - Casting style.
 * @property {string} specLabel - Word the vocation uses for a specialisation.
 * @property {number[]} listedLevels - Specialisation levels the vocation lists.
 * @property {number[]} slotLevels - Distinct pick levels, ascending.
 * @property {Record<string, number>} picksPerSlot - Picks per pick level.
 * @property {number[]} slots - Level of each pick, one entry per pick.
 * @property {Spec[]} specs - Specialisation trees.
 * @property {Feature[]} excluded - Features above the last pick level.
 * @property {{cross: number, crossCapped: boolean}} stats - Any-tree build count.
 * @property {DamageCounts} damage - Damage types across the talents.
 * @property {number} spellCount - Spells on the vocation's list.
 * @property {Record<string, number>} spellForms - Spell count per form.
 * @property {Aspect[]} aspects - Aspect candidates.
 * @property {string[]} extendedAssault - Trees that hold Extended Assault.
 * @property {string[]} standaloneCaps - Last-level talents with no prerequisite.
 * @property {string[]} shared - Feature names every tree shares.
 */
export interface Vocation<TTalent = Talent, TFeature = Feature> {
  slug: string;
  name: string;
  casting: Casting;
  specLabel: string;
  listedLevels: number[];
  slotLevels: number[];
  picksPerSlot: Record<string, number>;
  slots: number[];
  specs: Spec<TTalent, TFeature>[];
  excluded: TFeature[];
  stats: { cross: number; crossCapped: boolean };
  damage: DamageCounts;
  spellCount: number;
  spellForms: Record<string, number>;
  aspects: Aspect[];
  extendedAssault: string[];
  standaloneCaps: string[];
  shared: string[];
}

/**
 * Defence a spell's damage goes through.
 *
 * @typedef {'save' | 'attack' | 'none'} SpellDefence
 */
export type SpellDefence = 'save' | 'attack' | 'none';

/**
 * Damage-per-cast inputs of an instant spell.
 *
 * @interface InstantEv
 * @property {'instant'} kind - Instant spell.
 * @property {number} fd - Damage on cast per target.
 * @property {number} ft - Targets on cast.
 * @property {SpellDefence} fdef - Defence against the cast damage.
 * @property {boolean} fhalf - True when a save halves the cast damage.
 */
export interface InstantEv {
  kind: 'instant';
  fd: number;
  ft: number;
  fdef: SpellDefence;
  fhalf: boolean;
}

/**
 * Damage-per-cast inputs of a lasting spell.
 *
 * @interface SustainedEv
 * @property {'sustained'} kind - Lasting spell.
 * @property {number} dur - Duration in rounds.
 * @property {boolean} conc - True when the spell needs concentration.
 * @property {number} rider - Extra damage per weapon hit.
 * @property {string} riderTo - What the rider damage applies to.
 * @property {number} rd - Damage each round per target.
 * @property {number} rt - Targets each round.
 * @property {SpellDefence} rdef - Defence against the round damage.
 * @property {boolean} rhalf - True when a save halves the round damage.
 * @property {string} other - Other effects in words.
 * @property {string} notes - Extraction notes.
 */
export interface SustainedEv extends Omit<InstantEv, 'kind'> {
  kind: 'sustained';
  dur: number;
  conc: boolean;
  rider: number;
  riderTo: string;
  rd: number;
  rt: number;
  rdef: SpellDefence;
  rhalf: boolean;
  other: string;
  notes: string;
}

/**
 * Damage-per-cast inputs of a spell.
 *
 * @typedef {InstantEv | SustainedEv} SpellEv
 */
export type SpellEv = InstantEv | SustainedEv;

/**
 * Side-effect check of a damage-priced spell.
 *
 * @interface SpellSide
 * @property {'none' | 'minor' | 'moderate' | 'major'} weight - Weight of the side effects.
 * @property {'ok' | 'too_many' | 'too_few'} verdict - Verdict on the cast count.
 * @property {number} change - Cast change the check proposes.
 * @property {string} effects - Side effects in words.
 * @property {string} why - Reason for the verdict.
 */
export interface SpellSide {
  weight: 'none' | 'minor' | 'moderate' | 'major';
  verdict: 'ok' | 'too_many' | 'too_few';
  change: number;
  effects: string;
  why: string;
}

/**
 * Doubt about a spell's place on a list.
 *
 * @interface ListFit
 * @property {string} list - List slug.
 * @property {string} why - Reason for the doubt.
 */
export interface ListFit {
  list: string;
  why: string;
}

/**
 * Spell entry as the page uses it.
 *
 * @interface Spell
 * @property {string} slug - Spell slug.
 * @property {string} name - Spell name.
 * @property {number} level - Spell level, 0 for a cantrip.
 * @property {string[]} lists - Spell lists that hold the spell.
 * @property {number | null} anchor - Character level the spell unlocks at today.
 * @property {number} read - Character level from the read.
 * @property {'high' | 'medium' | 'low'} conf - Confidence of the read.
 * @property {number | null} rank - Rank within the comparison pass.
 * @property {string} why - Reason for the read.
 * @property {string} compared - Spells the read compared with.
 * @property {string} role - Spell role.
 * @property {number} targets - Typical targets.
 * @property {number} rounds - Typical rounds of effect.
 * @property {number | null} dmg - Damage per target.
 * @property {string} defence - Defence in words.
 * @property {string} action - Casting action.
 * @property {string} maintained - Upkeep in words.
 * @property {string} reagent - Reagent in words.
 * @property {ListFit[]} list_fit - List doubts.
 * @property {string[]} migration - Migration tags.
 * @property {string} mnotes - Migration notes.
 * @property {SpellEv} [ev] - Damage-per-cast inputs.
 * @property {SpellSide} [side] - Side-effect check.
 * @property {string[]} migration_dismissed - Migration tags ruled out.
 */
export interface Spell {
  slug: string;
  name: string;
  level: number;
  lists: string[];
  anchor: number | null;
  read: number;
  conf: 'high' | 'medium' | 'low';
  rank: number | null;
  why: string;
  compared: string;
  role: string;
  targets: number;
  rounds: number;
  dmg: number | null;
  defence: string;
  action: string;
  maintained: string;
  reagent: string;
  list_fit: ListFit[];
  migration: string[];
  mnotes: string;
  ev?: SpellEv;
  side?: SpellSide;
  migration_dismissed: string[];
}

/**
 * Named mode of a spell's Overcast.
 *
 * @interface OvercastMode
 * @property {string} name - Mode name.
 * @property {number} from - Spell level the mode opens at, as written.
 * @property {SpellEv} ev - Damage-per-cast inputs of the mode.
 */
export interface OvercastMode {
  name: string;
  from: number;
  ev: SpellEv;
}

/**
 * Overcast of a spell as its text writes it.
 *
 * @interface SpellOvercast
 * @property {string} spell - Spell name.
 * @property {number} step - Damage one Overcast step adds per target.
 * @property {OvercastMode[]} modes - Named modes with damage.
 */
export interface SpellOvercast {
  spell: string;
  step: number;
  modes: OvercastMode[];
}

/**
 * Everything the labs trees MDX pages author, read into the domain model.
 *
 * @interface TreesCorpus
 * @property {string} generated - Snapshot date of the trees.
 * @property {string} footer - Snapshot note shown under every page.
 * @property {Vocation[]} vocations - Vocations in file order.
 * @property {Spell[]} spells - Spells in catalogue order.
 * @property {SpellOvercast[]} overcasts - Overcasts in file order.
 */
export interface TreesCorpus {
  generated: string;
  footer: string;
  vocations: Vocation[];
  spells: Spell[];
  overcasts: SpellOvercast[];
}

/**
 * Talent with the slug of the tree it belongs to.
 *
 * @interface TreeTalent
 * @property {string} specSlug - Slug of the owning tree.
 */
export interface TreeTalent extends Talent {
  specSlug: string;
}

/**
 * Trees a talent may be taken from.
 *
 * @typedef {'any' | 'own'} TreeMode
 */
export type TreeMode = 'any' | 'own';

/**
 * Pricing rule of talents.
 *
 * @typedef {'picks' | 'points'} Pricing
 */
export type Pricing = 'picks' | 'points';

/**
 * How the points budget per level is set.
 *
 * @typedef {'median' | 'max'} BudgetMode
 */
export type BudgetMode = 'median' | 'max';

/**
 * Talent bought in the points model.
 *
 * @interface PointsBuy
 * @property {string} id - Talent id.
 * @property {number} at - Index of the pick level it was bought at.
 */
export interface PointsBuy {
  id: string;
  at: number;
}

/**
 * Progress through the points model on one vocation.
 *
 * @interface PointsState
 * @property {number} lvl - Index of the current pick level.
 * @property {PointsBuy[]} buys - Talents bought so far.
 */
export interface PointsState {
  lvl: number;
  buys: PointsBuy[];
}

/**
 * Selections on one vocation page.
 *
 * @interface VocState
 * @property {string | undefined} spec - Selected tree slug.
 * @property {string[]} picks - Picked talent ids, or `free`, one per slot.
 * @property {PointsState} [pts] - Points progress, created on first use.
 */
export interface VocState {
  spec: string | undefined;
  picks: string[];
  pts?: PointsState;
}

/**
 * Talent id to the cost the user set.
 *
 * @typedef {Record<string, number>} CostOverrides
 */
export type CostOverrides = Record<string, number>;

/**
 * Whole talent-tree page state.
 *
 * @interface TreesState
 * @property {TreeMode} mode - Trees a talent may be taken from.
 * @property {Pricing} pricing - Pricing rule of talents.
 * @property {BudgetMode} budget - How the points budget is set.
 * @property {Record<string, VocState>} voc - Selections per vocation slug.
 * @property {CostOverrides} costs - Costs the user set.
 */
export interface TreesState {
  mode: TreeMode;
  pricing: Pricing;
  budget: BudgetMode;
  voc: Record<string, VocState>;
  costs: CostOverrides;
}

/**
 * Draft cost of a talent and its reason.
 *
 * @interface DraftCost
 * @property {number} cost - Draft cost.
 * @property {string} why - Reason for the draft cost.
 */
export interface DraftCost {
  cost: number;
  why: string;
}

/**
 * Resolves a talent id to its current cost.
 *
 * @typedef {(id: string) => number} CostFn
 */
export type CostFn = (id: string) => number;

/**
 * Count of distinct point builds.
 *
 * @interface PointBuildCount
 * @property {number} count - Builds counted.
 * @property {boolean} capped - True when counting stopped at the cap.
 */
export interface PointBuildCount {
  count: number;
  capped: boolean;
}

/**
 * Display state of a tree node.
 *
 * @interface NodeState
 * @property {'taken' | 'other' | 'wait' | 'open'} cls - State class.
 * @property {string} text - State label.
 */
export interface NodeState {
  cls: 'taken' | 'other' | 'wait' | 'open';
  text: string;
}
