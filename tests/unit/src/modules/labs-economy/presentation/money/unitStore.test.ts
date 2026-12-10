/**
 * @fileoverview Unit tests for the atlas price unit store.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/money/unitStore.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  readUnit,
  resetUnit,
  serverUnit,
  subscribeUnit,
  UNIT_KEY,
  writeUnit,
} from '@/modules/labs-economy/presentation/money/unitStore';

describe('unitStore', () => {
  beforeEach(() => {
    resetUnit();
    window.localStorage.clear();
  });

  it('reads the default, then storage, then the chosen unit', () => {
    expect(serverUnit()).toBe('coin');
    expect(readUnit()).toBe('coin');
    window.localStorage.setItem(UNIT_KEY, 'wheat');
    expect(readUnit()).toBe('wheat');
    const listener = vi.fn();
    const off = subscribeUnit(listener);
    writeUnit('days');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(readUnit()).toBe('days');
    expect(window.localStorage.getItem(UNIT_KEY)).toBe('days');
    off();
    writeUnit('kcal');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps working when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readUnit()).toBe('coin');
    writeUnit('wheat');
    expect(readUnit()).toBe('wheat');
  });
});
