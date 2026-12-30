/**
 * @fileoverview Unit tests for the finder of stat blocks.
 *
 * @module tests/unit/scripts/metadata/monster/statBlocks.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { findStatBlocks } from '@scripts/metadata/monster/statBlocks';
import { describe, expect, it } from 'vitest';
import { golden } from '../golden/goldenFixture';

const PAGE = `# Hive

<BlendedImage src="/hive.webp" alt="Hive" />

## The Mother

<Monster defence="10">

## Traits

<Statlet kind="creature">

#### Drone (Swarm)

</Statlet>

<Statlet kind="object">

#### Wax Comb

</Statlet>

</Monster>
`;

describe('findStatBlocks', () => {
  const found = findStatBlocks(golden(PAGE, 'monster').blocks);

  it('gives a monster the last heading above it and a statlet its own', () => {
    expect(found.map(({ title }) => title)).toEqual([
      'The Mother',
      'Drone (Swarm)',
      'Wax Comb',
    ]);
    expect(found[1].anchor).toBe('drone-swarm');
  });

  it('tells objects from creatures', () => {
    expect(found.map(({ isObject }) => isObject)).toEqual([false, false, true]);
  });

  it('gives the image to the creatures only', () => {
    expect(found.map(({ image }) => image)).toEqual([
      '/hive.webp',
      '/hive.webp',
      undefined,
    ]);
  });
});
