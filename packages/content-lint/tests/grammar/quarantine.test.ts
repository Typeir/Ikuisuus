/**
 * @fileoverview Tests for reading quarantined content paths as their live counterparts.
 */
import { describe, expect, it } from 'vitest';

import { QUARANTINE_FOLDER, withoutQuarantine } from '../../src/grammar/quarantine.ts';

describe('withoutQuarantine', () => {
  it('drops the leading quarantine folder', () => {
    expect(withoutQuarantine(`${QUARANTINE_FOLDER}/en/monsters/albedo.sheet.mdx`)).toBe('en/monsters/albedo.sheet.mdx');
  });

  it('leaves a live path unchanged', () => {
    expect(withoutQuarantine('en/monsters/albedo.sheet.mdx')).toBe('en/monsters/albedo.sheet.mdx');
  });

  it('leaves a folder that only starts with the same letters unchanged', () => {
    expect(withoutQuarantine('quarantined/en/x.mdx')).toBe('quarantined/en/x.mdx');
  });
});
