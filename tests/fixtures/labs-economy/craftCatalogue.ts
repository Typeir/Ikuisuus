/**
 * @fileoverview Small crafting catalogue the bench tests share.
 *
 * @module tests/fixtures/labs-economy/craftCatalogue
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import type { CraftCatalogue } from '@/modules/labs-economy/domain/craft/catalogue';

/**
 * Catalogue with two chassis, three arts, two armours and the six upper rungs.
 *
 * @constant CATALOGUE
 * @type {CraftCatalogue}
 */
export const CATALOGUE: CraftCatalogue = {
  chassis: [
    { name: 'Hilted', die: '1d6', lo: 0.6, hi: 1.8 },
    { name: 'Hafted', die: '1d6', lo: 0.06, hi: 0.6 },
  ],
  arts: [
    {
      name: 'Vexing',
      chassis: 'Hilted',
      finish: 'Edged',
      masteries: 'Vex, Parry',
      blow: 'Confusing',
      attributes: 'Edged, Finesse, Pointed, Two-handed, Unwieldy',
    },
    {
      name: 'Binding',
      chassis: 'Hafted, Hilted',
      finish: 'Edged',
      masteries: 'Hamper, Harry',
      blow: 'Disarming',
      attributes: 'Bind, Finesse, Reach',
    },
    {
      name: 'Crushing',
      chassis: 'Hafted',
      finish: 'Blunt',
      masteries: 'Push, Rattle',
      blow: 'Sundering',
      attributes: 'Blunt, Cruel, Two-handed, Unwieldy',
    },
  ],
  attributes: [
    { name: 'Edged', steps: 1 },
    { name: 'Pointed', steps: 1 },
    { name: 'Unwieldy', steps: 1 },
    { name: 'Two-handed', steps: 2, bigger: true },
    { name: 'Finesse' },
    { name: 'Reach' },
    { name: 'Bind' },
  ],
  armours: [
    {
      name: 'Full harness',
      group: 'heavy',
      stat: 'Deflect',
      value: 9,
      price: 70,
      materials: 5,
    },
    {
      name: 'Shield',
      group: 'shield',
      stat: 'Dodge',
      value: 2,
      price: 1.2,
      materials: 3,
    },
  ],
  rungs: [
    { name: 'Ruined', step: -4, factor: 0.1 },
    { name: 'Shoddy', step: -1, factor: 0.6 },
    { name: 'Mundane', step: 0, dc: 10 },
    { name: 'Enhanced', step: 1, material: 14, dc: 20 },
    { name: 'Superior', step: 2, material: 100, dc: 30 },
    { name: 'Supreme', step: 3, material: 210, dc: 40 },
    { name: 'Perfected', step: 4, material: 400, dc: 50 },
    { name: 'True', step: 5, material: 1200, dc: 60 },
  ],
  enchants: [
    { name: 'Kindled', on: 'weapon', grows: 'rung', text: '+{n} fire damage' },
    { name: 'Keen', on: 'weapon', grows: 'flat', text: '+{n} accuracy' },
    { name: 'Warded', on: 'armour', grows: 'flat', text: '+{n} Deflect' },
  ],
  gems: [
    {
      name: 'Ember',
      on: 'weapon',
      aspect: 'damage:fire',
      text: '{n} times per Repose, deal {die} fire damage',
    },
    {
      name: 'Cinder',
      on: 'weapon',
      aspect: 'damage:fire',
      text: '{n} times per Repose, set the target alight',
    },
    {
      name: 'Bulwark',
      on: 'armour',
      aspect: 'ward',
      text: '{n} times per Recovery, ignore a hit',
    },
  ],
  purses: [
    { name: 'track', colour: 'silver', values: [44, 58, 70, 79, 87, -5] },
    { name: 'hoard', colour: 'gold', values: [110, 115, 130, 566, 606] },
  ],
  rarities: [
    { name: 'Common', from: 50 },
    { name: 'Rare', from: 2000 },
  ],
  rules: {
    surplus: 3,
    jewel: 1.5,
    counts: [1, 1.5, 2, 3, 5],
    ladder: ['1', '1d4', '1d6', '1d8', '1d10', '1d12', '2d8', '2d10', '2d12'],
  },
};
