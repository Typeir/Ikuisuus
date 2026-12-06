/**
 * @fileoverview Tests for the user PATH contamination check used by `ik setup`.
 *
 * @module tests/unit/scripts/multirepo/pathContamination.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import {
  describeMachineContamination,
  normalizePathEntry,
  splitPath,
} from '../../../../scripts/multirepo/pathContamination';

/**
 * A machine PATH as Windows ships it.
 */
const MACHINE = [
  'C:\\Windows\\system32',
  'C:\\Windows',
  'C:\\Windows\\System32\\Wbem',
  'C:\\Program Files\\Git\\cmd',
];

describe('splitPath', () => {
  it('drops empty and blank entries', () => {
    expect(splitPath('C:\\a;;C:\\b; ;\n')).toEqual(['C:\\a', 'C:\\b']);
  });

  it('reads an empty value as no entries', () => {
    expect(splitPath('')).toEqual([]);
  });
});

describe('normalizePathEntry', () => {
  it('folds case and trailing slashes', () => {
    expect(normalizePathEntry('C:\\Windows\\System32\\')).toBe(
      'c:\\windows\\system32',
    );
    expect(normalizePathEntry('C:/Tools//')).toBe('c:/tools');
  });
});

describe('describeMachineContamination', () => {
  it('passes a user PATH that holds only its own entries', () => {
    const user = ['C:\\Users\\me\\AppData\\Local\\fnm', 'C:\\Users\\me\\.ik'];
    expect(describeMachineContamination(user, MACHINE)).toBeNull();
  });

  it('names the machine entries a setx copy left behind', () => {
    const user = ['C:\\Users\\me\\bin', ...MACHINE];
    expect(describeMachineContamination(user, MACHINE)).toBe(
      'Your user PATH repeats 4 machine PATH entries (C:\\Windows\\system32, C:\\Windows, ...).',
    );
  });

  it('matches across case and trailing slashes', () => {
    const user = ['c:\\windows\\SYSTEM32\\'];
    expect(describeMachineContamination(user, MACHINE)).toBe(
      'Your user PATH repeats 1 machine PATH entry (c:\\windows\\SYSTEM32\\).',
    );
  });

  it('passes everything when the machine PATH is empty', () => {
    expect(describeMachineContamination(MACHINE, [])).toBeNull();
  });
});
