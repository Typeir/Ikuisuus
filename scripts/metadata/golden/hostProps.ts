/**
 * @fileoverview Checks the attributes of slot hosts against the slot schema.
 *
 * @module scripts/metadata/golden/hostProps
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { SLOT_HOSTS } from '@/modules/library/domain/slots';

/** Props any component takes. */
const COMMON_PROPS = new Set(['id', 'className', 'children', 'style']);

/** Props of the entry components that hold no slot. */
const ENTRY_PROPS = ['kind', 'mark', 'collapsible', 'open', 'skin', 'ornament'];

/** Props of each host that are not slots. */
const HOST_PROPS: Readonly<Record<string, readonly string[]>> = {
  Feature: ENTRY_PROPS,
  Trait: ENTRY_PROPS,
  Curse: ENTRY_PROPS,
  Action: ENTRY_PROPS,
  Statlet: ['kind'],
  Heirloom: ['kind'],
  Trinket: ['kind'],
  Spell: ['name'],
};

/** Element names of the slots of every host. */
const SLOT_ELEMENTS = new Set(
  Object.values(SLOT_HOSTS).flatMap((slots) => Object.values(slots)),
);

/**
 * Whether an element is written as a slot; the page gives one a slot name only inside a host that has it.
 *
 * @param {string} element - Element name
 * @returns {boolean} True for the element of a slot that is not a host itself
 */
export function isSlotElement(element: string): boolean {
  return SLOT_ELEMENTS.has(element) && !Object.hasOwn(SLOT_HOSTS, element);
}

/**
 * Whether a component accepts a slot.
 *
 * @param {string} component - Component name
 * @param {string} name - Attribute name
 * @returns {boolean} True for a slot of that component
 */
export function isSlot(component: string, name: string): boolean {
  return Object.hasOwn(SLOT_HOSTS[component] ?? {}, name);
}

/**
 * Whether an attribute is neither a slot nor a prop of its host.
 *
 * @param {string} component - Component name
 * @param {string} name - Attribute name
 * @returns {boolean} True for an unknown slot
 */
export function isUnknownSlot(component: string, name: string): boolean {
  return (
    Object.hasOwn(SLOT_HOSTS, component) &&
    !isSlot(component, name) &&
    !COMMON_PROPS.has(name) &&
    !/^(?:data|aria)-/.test(name) &&
    !(HOST_PROPS[component] ?? []).includes(name)
  );
}
