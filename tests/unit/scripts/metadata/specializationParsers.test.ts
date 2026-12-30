/**
 * @fileoverview Specialization parser unit tests.
 * @description Covers always-prepared spell
 * tables and specialization spellcasting detection.
 *
 * @module tests/unit/scripts/metadata/specializationParsers.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-07
 */

import {
  parseAlwaysPreparedSpells,
  parseSpecializationSpellcasting,
} from '@scripts/metadata/specializationParsers';
import { describe, expect, it } from 'vitest';

const PREPARED_SOURCE = `
## 3rd Level – Domain Spells

| Level | Spells |
| ----- | ------ |
| 3     | [Fireball](/en/library/spells/fireball), [Haste](/en/library/spells/haste) |
`;

describe('parseAlwaysPreparedSpells', () => {
  it('reads the level-spells table when the prepared keyword is present', () => {
    expect(parseAlwaysPreparedSpells(PREPARED_SOURCE)).toEqual([
      { level: 3, spells: ['Fireball', 'Haste'] },
    ]);
  });

  it('returns undefined for a prepared list without a table', () => {
    expect(
      parseAlwaysPreparedSpells('Your domain spells are always prepared.\n'),
    ).toBeUndefined();
  });

  it('stops at the end of the table', () => {
    expect(
      parseAlwaysPreparedSpells(
        `${PREPARED_SOURCE}\n| Level | Spells |\n| 5 | Fly |\n`,
      ),
    ).toHaveLength(1);
  });

  it('returns undefined without the always-prepared keyword', () => {
    expect(
      parseAlwaysPreparedSpells('# Fighter\n\nNo table.\n'),
    ).toBeUndefined();
  });
});

describe('parseSpecializationSpellcasting', () => {
  const THIRD_CASTER = `
## Spellcasting

Spell save DC uses your Charisma modifier.

| Level | 1st | 2nd | 3rd |
| ----- | --- | --- | --- |
| 5     | 4   | 2   | -   |
`;

  it('detects ability and third-caster progression from the slot table', () => {
    expect(parseSpecializationSpellcasting(THIRD_CASTER)).toEqual({
      ability: 'Charisma',
      progression: 'Third',
    });
  });

  it('detects full progression from 9th-level slots', () => {
    const full = `
## Arcane Trickster

**CHA** is your casting ability

| Level | 8th | 9th |
| ----- | --- | --- |
| 17    | 1   | 1   |
`;
    expect(parseSpecializationSpellcasting(full)).toEqual({
      ability: 'Charisma',
      progression: 'Full',
    });
  });

  it('falls back to Wisdom when no ability is named', () => {
    const unnamed = `
## Arcane Trickster

| Level | 1st |
| ----- | --- |
| 3     | 2   |
`;
    expect(parseSpecializationSpellcasting(unnamed)?.ability).toBe('Wisdom');
  });

  it('returns undefined without a spellcasting heading or slot table', () => {
    expect(
      parseSpecializationSpellcasting('# Fighter\n\nNo magic.\n'),
    ).toBeUndefined();
    expect(
      parseSpecializationSpellcasting('## Spellcasting\n\nNo table yet.\n'),
    ).toBeUndefined();
  });
});
