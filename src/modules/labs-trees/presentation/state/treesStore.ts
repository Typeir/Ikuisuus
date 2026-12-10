/**
 * @fileoverview Client store of the labs trees pages, kept across client navigations like the artifact's memory.
 *
 * @module modules/labs-trees/presentation/state/treesStore
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { useSyncExternalStore } from 'react';

import { DEFAULT_KNOBS, type SpellKnobs } from '../../domain/spells/model';
import { parseCostOverrides } from '../../domain/trees/points';
import { initialTreesState } from '../../domain/trees/state';
import type {
  CostOverrides,
  PointBuildCount,
  TreesState,
} from '../../domain/types';

/**
 * Local storage key of the cost overrides, as the artifact names it.
 *
 * @constant COSTS_KEY
 * @type {string}
 */
export const COSTS_KEY = 'trees-costs';

/**
 * State of every labs trees page.
 *
 * @interface TreesStore
 * @property {TreesState} trees - Vocation page state.
 * @property {SpellKnobs} knobs - Spell-tier knobs.
 */
export interface TreesStore {
  trees: TreesState;
  knobs: SpellKnobs;
}

/**
 * Change applied to the store.
 *
 * @typedef {(s: TreesStore) => TreesStore} StoreUpdate
 */
export type StoreUpdate = (s: TreesStore) => TreesStore;

/**
 * State the server renders and the client starts from.
 *
 * @constant SERVER_STORE
 * @type {TreesStore}
 */
const SERVER_STORE: TreesStore = {
  trees: initialTreesState(),
  knobs: { ...DEFAULT_KNOBS },
};

/**
 * Point-build counts shared by every page.
 *
 * @constant BUILD_CACHE
 * @type {Map<string, PointBuildCount>}
 */
export const BUILD_CACHE = new Map<string, PointBuildCount>();

/**
 * Listeners of store changes.
 *
 * @constant listeners
 * @type {Set<() => void>}
 */
const listeners = new Set<() => void>();

/**
 * Current client state.
 *
 * @type {TreesStore}
 */
let current: TreesStore = SERVER_STORE;

/**
 * True once the stored costs are read.
 *
 * @type {boolean}
 */
let loaded = false;

/**
 * Reads the stored cost overrides, empty when storage fails.
 *
 * @function readCosts
 * @returns {CostOverrides} Overrides.
 */
function readCosts(): CostOverrides {
  try {
    return parseCostOverrides(window.localStorage.getItem(COSTS_KEY));
  } catch {
    return {};
  }
}

/**
 * Stores the cost overrides, ignoring storage failures.
 *
 * @function writeCosts
 * @param {CostOverrides} costs - Overrides.
 * @returns {void}
 */
function writeCosts(costs: CostOverrides): void {
  try {
    window.localStorage.setItem(COSTS_KEY, JSON.stringify(costs));
  } catch {
    return;
  }
}

/**
 * Returns the client state, reading the stored costs once.
 *
 * @function clientSnapshot
 * @returns {TreesStore} Current state.
 */
function clientSnapshot(): TreesStore {
  if (!loaded) {
    loaded = true;
    current = { ...current, trees: { ...current.trees, costs: readCosts() } };
  }
  return current;
}

/**
 * Returns the server state.
 *
 * @function serverSnapshot
 * @returns {TreesStore} Initial state.
 */
function serverSnapshot(): TreesStore {
  return SERVER_STORE;
}

/**
 * Registers a listener for store changes.
 *
 * @function subscribe
 * @param {() => void} listener - Called after each change.
 * @returns {() => void} Unsubscribe.
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Applies a change, stores changed costs and notifies listeners.
 *
 * @function updateTreesStore
 * @param {StoreUpdate} update - Change.
 * @returns {void}
 */
export function updateTreesStore(update: StoreUpdate): void {
  const before = clientSnapshot();
  current = update(before);
  if (current.trees.costs !== before.trees.costs)
    writeCosts(current.trees.costs);
  listeners.forEach((l) => l());
}

/**
 * Restores the initial state so the next read loads storage again.
 *
 * @function resetTreesStore
 * @returns {void}
 */
export function resetTreesStore(): void {
  current = SERVER_STORE;
  loaded = false;
  BUILD_CACHE.clear();
  listeners.forEach((l) => l());
}

/**
 * Returns the store state and its update function.
 *
 * @function useTreesStore
 * @returns {[TreesStore, (update: StoreUpdate) => void]} State and update.
 */
export function useTreesStore(): [TreesStore, (update: StoreUpdate) => void] {
  return [
    useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot),
    updateTreesStore,
  ];
}
