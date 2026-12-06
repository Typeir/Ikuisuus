/**
 * @fileoverview Turns React's act() warnings into test failures.
 *
 * @module tests/setup/actWarnings
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { format } from 'node:util';

/** Phrases that occur in every act() warning of React 19, and in nothing else it logs. */
const ACT_WARNING =
  /not wrapped in act\(|support act\(|overlapping act\(\)|You called act\(|inside an `act` scope/;

/**
 * Collects act() warnings until a test ends.
 *
 * @interface ActWarnings
 * @property {(args: unknown[]) => boolean} record - Keeps the arguments of a console call when they are an act() warning
 * @property {() => void} flush - Throws when a warning was recorded since the last call.
 */
export interface ActWarnings {
  record: (args: unknown[]) => boolean;
  flush: () => void;
}

/**
 * Creates an empty collector.
 *
 * @returns {ActWarnings} The collector.
 */
export function createActWarnings(): ActWarnings {
  let messages = new Set<string>();

  return {
    record: (args) => {
      if (typeof args[0] !== 'string' || !ACT_WARNING.test(args[0])) {
        return false;
      }
      messages.add(format(...args).split('\n')[0]);
      return true;
    },
    flush: () => {
      if (messages.size === 0) return;
      const list = [...messages].join('\n');
      messages = new Set();
      throw new Error(`React act() warning:\n${list}`);
    },
  };
}
