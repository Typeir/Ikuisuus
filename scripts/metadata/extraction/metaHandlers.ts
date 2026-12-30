/**
 * @fileoverview Custom Meta Handler Registry
 * @description Implements extraction handlers for `<Meta customHandler="...">` directives.
 *
 * @module scripts/metadata/extraction/metaHandlers
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-14
 */

import type { MonsterFeature } from '@/lib/types/feature';
import { slotText, type Slots } from '../monster/statSlots';

/**
 * Signature for a meta handler function.
 *
 * @callback MetaHandler
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text of the feature
 * @param {Record<string, string>} attrs - Additional attributes from the Meta tag
 * @param {Slots} slots - Slots of the stat block inside the feature
 */
type MetaHandler = (
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
  slots: Slots,
) => void;

/** Meta keys of a component by the slot that fills them. */
const COMPONENT_KEYS: Readonly<Record<string, string>> = {
  componentDefence: 'defence',
  componentHP: 'hitPoints',
  damageThreshold: 'damageThreshold',
  componentResistances: 'resistances',
  componentImmunities: 'immunities',
};

/**
 * Copies the stats of a destructible part, and how many of it there are.
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text
 * @param {Record<string, string>} attrs - Meta tag attributes
 * @param {Slots} slots - Slots of the part
 */
function handleDestructibleComponent(
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
  slots: Slots,
): void {
  for (const [key, slot] of Object.entries(COMPONENT_KEYS)) {
    const value = slotText(slots, slot);
    if (value) feat.meta = { ...feat.meta, [key]: value };
  }
  const countMatch = body.match(/has\s+(\d+)\s/i);
  if (countMatch) feat.meta = { ...feat.meta, componentCount: countMatch[1] };

  applyPassthroughAttrs(feat, attrs);
}

/**
 * Extracts mark-target mechanics
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text
 * @param {Record<string, string>} attrs - Meta tag attributes
 */
function handleMarkTarget(
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
): void {
  const markMatch = body.match(/\*\*(.+?)\*\*\s+until\s+(.+?)[.]/i);
  if (markMatch) {
    feat.meta = {
      ...feat.meta,
      markCondition: markMatch[1],
      markDuration: markMatch[2],
    };
  }

  const limitMatch = body.match(/only\s+one\s+creature/i);
  if (limitMatch) feat.meta = { ...feat.meta, markLimit: '1' };

  applyPassthroughAttrs(feat, attrs);
}

/**
 * Extracts auto-hit attack data
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text
 * @param {Record<string, string>} attrs - Meta tag attributes
 */
function handleAutoHit(
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
): void {
  feat.meta = { ...feat.meta, autoHit: 'true' };

  const dmgMatch = body.match(
    /takes?\s+\*?\*?(\d+(?:\s*\([^)]+\))?)\s+(\w+)\s+damage/i,
  );
  if (dmgMatch) {
    feat.meta = {
      ...feat.meta,
      autoHitDamage: dmgMatch[1],
      autoHitDamageType: dmgMatch[2].toLowerCase(),
    };
  }

  const rangeMatch = body.match(/within\s+\*?\*?([^*]+?)\*?\*?\./i);
  if (rangeMatch)
    feat.meta = { ...feat.meta, autoHitRange: rangeMatch[1].trim() };

  const bypassMatch = body.match(/cannot miss except\s+(.+?)\./i);
  if (bypassMatch)
    feat.meta = { ...feat.meta, autoHitBypass: bypassMatch[1].trim() };

  applyPassthroughAttrs(feat, attrs);
}

/**
 * Extracts summoning data
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text
 * @param {Record<string, string>} attrs - Meta tag attributes
 * @param {Slots} slots - Slots of the summoned creature
 */
function handleSummon(
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
  slots: Slots,
): void {
  const countMatch = body.match(/deploys?\s+up\s+to\s+(\w+)\s+\*?\*?(\w+)/i);
  if (countMatch) {
    feat.meta = {
      ...feat.meta,
      summonCount: countMatch[1],
      summonName: countMatch[2],
    };
  }

  const rangeMatch = body.match(/within\s+(\d+\s*ft\.?)/i);
  if (rangeMatch) feat.meta = { ...feat.meta, summonRange: rangeMatch[1] };

  const speed = slotText(slots, 'speed');
  if (speed) feat.meta = { ...feat.meta, summonSpeed: speed };

  const tetheredMatch = body.match(/\*\*Tethered\*\*/i);
  if (tetheredMatch) feat.meta = { ...feat.meta, summonTethered: 'true' };

  applyPassthroughAttrs(feat, attrs);
}

/**
 * Extracts geometric teleportation mechanics
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text
 * @param {Record<string, string>} attrs - Meta tag attributes
 */
function handleGeometryTeleport(
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
): void {
  feat.meta = { ...feat.meta, geometryTeleport: 'true' };

  const constraintMatch = body.match(
    /maintains?\s+the\s+exact\s+same\s+distance/i,
  );
  if (constraintMatch) {
    feat.meta = { ...feat.meta, teleportConstraint: 'fixed_distance' };
  }

  const anchorMatch = body.match(
    /from\s+the\s+creature\s+currently\s+\*?\*?(.+?)\*?\*?\./i,
  );
  if (anchorMatch) {
    feat.meta = { ...feat.meta, teleportAnchor: anchorMatch[1].trim() };
  }

  const immuneMatch = body.match(/immune\s+to\s+all\s+damage\s+and\s+effects/i);
  if (immuneMatch) {
    feat.meta = { ...feat.meta, teleportImmunity: 'true' };
  }

  const noAooMatch = body.match(/does not provoke opportunity attacks/i);
  if (noAooMatch) feat.meta = { ...feat.meta, teleportNoAoO: 'true' };

  applyPassthroughAttrs(feat, attrs);
}

/**
 * Extracts damage reflection/link mechanics
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text
 * @param {Record<string, string>} attrs - Meta tag attributes
 */
function handleDamageReflection(
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
): void {
  feat.meta = { ...feat.meta, damageReflection: 'true' };

  const rangeMatch = body.match(/within\s+(\d+)\s+feet/i);
  if (rangeMatch) feat.meta = { ...feat.meta, reflectionRange: rangeMatch[1] };

  const saveMatch = body.match(/DC\s+(\d+)\s+(\w+)\s+saving throw/i);
  if (saveMatch) {
    feat.meta = {
      ...feat.meta,
      reflectionSaveDC: saveMatch[1],
      reflectionSaveAbility: saveMatch[2].toLowerCase(),
    };
  }

  const durationMatch = body.match(/for\s+(\d+\s+\w+)/i);
  if (durationMatch) {
    feat.meta = { ...feat.meta, reflectionDuration: durationMatch[1] };
  }

  const healDrainMatch = body.match(/healing.*?instead\s+granted/i);
  if (healDrainMatch) feat.meta = { ...feat.meta, reflectionHealing: 'drain' };

  applyPassthroughAttrs(feat, attrs);
}

/**
 * Passthrough handler for mechanics not parsed here.
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} _body - Raw body text (unused)
 * @param {Record<string, string>} attrs - Meta tag attributes
 */
function handleTextPipe(
  feat: MonsterFeature,
  _body: string,
  attrs: Record<string, string>,
): void {
  feat.meta = { ...feat.meta, textPipe: 'true' };
  applyPassthroughAttrs(feat, attrs);
}

/**
 * Extracts environmental zone mechanics
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text
 * @param {Record<string, string>} attrs - Meta tag attributes
 */
function handleEnvironmentalZone(
  feat: MonsterFeature,
  body: string,
  attrs: Record<string, string>,
): void {
  feat.meta = { ...feat.meta, environmentalZone: 'true' };

  const durationMatch = body.match(
    /for\s+the\s+next\s+\*?\*?(\d+)\s+rounds?\*?\*?/i,
  );
  if (durationMatch) {
    feat.meta = { ...feat.meta, zoneDuration: `${durationMatch[1]} rounds` };
  }

  const radiusMatch = body.match(/(\d+)-mile\s+radius/i);
  if (radiusMatch) {
    feat.meta = { ...feat.meta, zoneRadius: `${radiusMatch[1]} mile` };
  }

  const conditionMatches = body.matchAll(
    /\[(\w+(?:\s+\w+)?)\]\([^)]+\/conditions\)/gi,
  );
  const conditions: string[] = [];
  for (const m of conditionMatches) {
    conditions.push(m[1]);
  }
  if (conditions.length > 0) {
    feat.meta = { ...feat.meta, zoneConditions: conditions.join(', ') };
  }

  const visMatch = body.match(
    /visibility\s+is\s+reduced\s+to\s+\*?\*?(\d+\s*feet)\*?\*?/i,
  );
  if (visMatch) {
    feat.meta = { ...feat.meta, zoneVisibility: visMatch[1] };
  }

  applyPassthroughAttrs(feat, attrs);
}

/**
 * Copies any non-reserved attributes from the Meta tag into `feat.meta`.
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {Record<string, string>} attrs - Additional Meta tag attributes
 */
function applyPassthroughAttrs(
  feat: MonsterFeature,
  attrs: Record<string, string>,
): void {
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'customHandler') continue;
    if (!feat.meta?.[key]) {
      feat.meta = { ...feat.meta, [key]: value };
    }
  }
}

/**
 * Registry mapping handler names to their implementation functions.
 * @type {Record<string, MetaHandler>}
 */
const HANDLER_REGISTRY: Record<string, MetaHandler> = {
  destructible_component: handleDestructibleComponent,
  mark_target: handleMarkTarget,
  auto_hit: handleAutoHit,
  summon: handleSummon,
  geometry_teleport: handleGeometryTeleport,
  damage_reflection: handleDamageReflection,
  text_pipe: handleTextPipe,
  environmental_zone: handleEnvironmentalZone,
};

/**
 * Dispatches a feature to the appropriate meta handler based on its
 * `customHandler` name.
 *
 * @param {MonsterFeature} feat - Feature to enrich
 * @param {string} body - Raw body text of the feature
 * @param {string} handlerName - Handler name from the Meta tag
 * @param {Record<string, string>} attrs - Additional Meta tag attributes
 * @param {Slots} [slots] - Slots of the stat block inside the feature
 * @returns {boolean} True if a handler was found and executed
 */
export function applyMetaHandler(
  feat: MonsterFeature,
  body: string,
  handlerName: string,
  attrs: Record<string, string>,
  slots: Slots = {},
): boolean {
  const handler = HANDLER_REGISTRY[handlerName];
  if (!handler) {
    feat.flags.push('unparseable');
    feat.meta = { ...feat.meta, unknownHandler: handlerName };
    return false;
  }

  handler(feat, body, attrs, slots);
  return true;
}

/**
 * Returns the list of all registered handler names.
 *
 * @returns {string[]} Registered handler names
 */
export function getRegisteredHandlers(): string[] {
  return Object.keys(HANDLER_REGISTRY);
}

export type { MetaHandler };

