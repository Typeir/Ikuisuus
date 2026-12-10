/**
 * @fileoverview Browser store of the atlas price unit, shared by every price on the page.
 *
 * @module modules/labs-economy/presentation/money/unitStore
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/** Storage key the artifact used for the chosen unit. */
export const UNIT_KEY = 'atlas-unit';

/** Unit every price shows before the browser store is read. */
export const DEFAULT_UNIT = 'coin';

/** Listeners to unit changes. */
const listeners = new Set<() => void>();

/** Unit chosen in this page view, which wins over storage. */
let chosen: string | null = null;

/**
 * Subscribes to unit changes.
 *
 * @param {() => void} listener - Called after each change.
 * @returns {() => void} Unsubscribe.
 */
export function subscribeUnit(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Reads the chosen unit, then local storage, then the default.
 *
 * @returns {string} Unit key.
 */
export function readUnit(): string {
  if (chosen) return chosen;
  try {
    return window.localStorage.getItem(UNIT_KEY) ?? DEFAULT_UNIT;
  } catch {
    return DEFAULT_UNIT;
  }
}

/**
 * Returns the unit used while rendering on the server.
 *
 * @returns {string} Default unit key.
 */
export function serverUnit(): string {
  return DEFAULT_UNIT;
}

/**
 * Chooses a unit, stores it where storage allows and notifies every price.
 *
 * @param {string} unit - Unit key.
 */
export function writeUnit(unit: string): void {
  chosen = unit;
  try {
    window.localStorage.setItem(UNIT_KEY, unit);
  } catch {
    chosen = unit;
  }
  listeners.forEach((l) => l());
}

/**
 * Forgets the unit chosen in this page view.
 */
export function resetUnit(): void {
  chosen = null;
}
