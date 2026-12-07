/**
 * persistentUiStorage Tests
 *
 * @fileoverview Covers reading stored preferences and stamping the root.
 *
 * @module tests/unit/src/lib/context/persistentUiStorage.test
 * @author Typeir
 * @version 1.0.0
 * @since 2026-09-10
 */

import {
  readPersistedState,
  writePersistedState,
} from '@/lib/context/persistentUiStorage';
import {
  DEFAULT_PERSISTENT_UI_STATE,
  PERSISTENT_UI_STORAGE_KEY,
  type PersistentUiState,
} from '@/lib/types/persistentUiState';
import { beforeEach, describe, expect, it } from 'vitest';

/** Clears every layer the storage port reads from. */
function clearStorage(): void {
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = `${PERSISTENT_UI_STORAGE_KEY}=; Max-Age=0; Path=/`;
  document.cookie = 'data-theme=; Max-Age=0; Path=/';
}

describe('persistentUiStorage', () => {
  beforeEach(clearStorage);

  describe('readPersistedState', () => {
    it('should return display defaults with nothing stored', () => {
      const state = readPersistedState([]);

      expect(state.textScale).toBe(1);
      expect(state.proseMeasure).toBe(100);
      expect(state.constrainedHue).toBe(false);
    });

    it('should ship the ticker drawn and the section frames off', () => {
      const state = readPersistedState([]);

      expect(state.streamText).toBe(true);
      expect(state.sectionDecor).toBe(false);
    });

    it('should read stored decorator preferences', () => {
      localStorage.setItem(
        PERSISTENT_UI_STORAGE_KEY,
        JSON.stringify({ streamText: false, sectionDecor: false }),
      );

      const state = readPersistedState([]);

      expect(state.streamText).toBe(false);
      expect(state.sectionDecor).toBe(false);
    });

    it('should keep the shipped defaults when a stored flag is not a boolean', () => {
      localStorage.setItem(
        PERSISTENT_UI_STORAGE_KEY,
        JSON.stringify({ streamText: 'off', sectionDecor: null }),
      );

      const state = readPersistedState([]);

      expect(state.streamText).toBe(true);
      expect(state.sectionDecor).toBe(false);
    });

    it('should read stored display preferences', () => {
      localStorage.setItem(
        PERSISTENT_UI_STORAGE_KEY,
        JSON.stringify({
          textScale: 1.5,
          proseMeasure: 111,
          constrainedHue: true,
        }),
      );

      const state = readPersistedState([]);

      expect(state.textScale).toBe(1.5);
      expect(state.proseMeasure).toBe(111);
      expect(state.constrainedHue).toBe(true);
    });

    it('should reject non-positive and non-numeric stored values', () => {
      localStorage.setItem(
        PERSISTENT_UI_STORAGE_KEY,
        JSON.stringify({ textScale: -2, proseMeasure: null }),
      );

      const state = readPersistedState([]);

      expect(state.textScale).toBe(1);
      expect(state.proseMeasure).toBe(100);
    });

    it('should floor a stored text scale at half the base size', () => {
      localStorage.setItem(
        PERSISTENT_UI_STORAGE_KEY,
        JSON.stringify({ textScale: 0.1 }),
      );

      expect(readPersistedState([]).textScale).toBe(0.5);
    });

    it('should hide quarantined pages unless a boolean is stored', () => {
      expect(readPersistedState([]).showQuarantine).toBe(false);

      localStorage.setItem(
        PERSISTENT_UI_STORAGE_KEY,
        JSON.stringify({ showQuarantine: 'yes' }),
      );
      expect(readPersistedState([]).showQuarantine).toBe(false);
    });

    it('should round-trip the quarantine preference', () => {
      writePersistedState({
        ...DEFAULT_PERSISTENT_UI_STATE,
        showQuarantine: true,
      });

      expect(readPersistedState([]).showQuarantine).toBe(true);
    });

    it('should survive a corrupt payload', () => {
      localStorage.setItem(PERSISTENT_UI_STORAGE_KEY, '{ not json');

      expect(() => readPersistedState([])).not.toThrow();
    });
  });

  describe('writePersistedState', () => {
    const state: PersistentUiState = {
      ...DEFAULT_PERSISTENT_UI_STATE,
      textScale: 1.25,
      proseMeasure: 111,
      constrainedHue: true,
      streamText: false,
      sectionDecor: false,
    };

    it('should stamp preferences on the root element', () => {
      writePersistedState(state);

      const root = document.documentElement;
      expect(root.getAttribute('data-constrained-hue')).toBe('true');
      expect(root.getAttribute('data-stream-text')).toBe('false');
      expect(root.getAttribute('data-section-decor')).toBe('false');
      expect(root.style.getPropertyValue('--text-scale-user')).toBe('1.25');
      expect(root.style.getPropertyValue('--prose-measure')).toBe('111ch');
    });

    it('should serialise preferences into the store', () => {
      writePersistedState(state);

      const stored = JSON.parse(
        localStorage.getItem(PERSISTENT_UI_STORAGE_KEY) as string,
      );
      expect(stored.textScale).toBe(1.25);
      expect(stored.proseMeasure).toBe(111);
      expect(stored.constrainedHue).toBe(true);
      expect(stored.streamText).toBe(false);
      expect(stored.sectionDecor).toBe(false);
    });

    it('should round-trip through the storage port', () => {
      writePersistedState(state);

      const read = readPersistedState([]);
      expect(read.textScale).toBe(1.25);
      expect(read.proseMeasure).toBe(111);
      expect(read.constrainedHue).toBe(true);
      expect(read.streamText).toBe(false);
      expect(read.sectionDecor).toBe(false);
    });
  });
});
