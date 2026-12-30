/**
 * @fileoverview Monster Generator — Statlet Tests
 * @description Quoted creature statlets and object blocks become sub-records
 * with their own features; sub-record tags roll up into the parent.
 *
 * @module tests/unit/scripts/metadata/generateMonsterMetadata.statlets.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-17
 *
 * @requires vitest Testing framework
 */

import { projectMonster } from '@scripts/metadata/generateMonsterMetadata';
import { compileGolden } from '@scripts/metadata/golden/compileGolden';
import { loadSharedData } from '@scripts/metadata/sharedData';
import { beforeAll, describe, expect, it } from 'vitest';

let sharedData: Awaited<ReturnType<typeof loadSharedData>>;

beforeAll(async () => {
  sharedData = await loadSharedData();
});

const PATH = 'src/content/en/monsters/hive.sheet.mdx';

/**
 * Projects a sheet.
 *
 * @param {string} source - MDX source
 * @param {string} filePath - Path of the file
 * @param {typeof sharedData} data - Shared game data
 * @returns {object[]} Records
 */
function read(source: string, filePath: string, data: typeof sharedData): object[] {
  const { record } = compileGolden(source, filePath, data, { kind: 'monster' });
  return projectMonster(record, filePath, data);
}

const SHEET = `---
source: Ikuisuus
contentType: monsters
---

# Hive Mother

<Monster
  size="Large"
  type="Aberration"
  alignment="Neutral Evil"
  defence="16 (natural)"
  deflect="5"
  dodge="1"
  hitPoints="120 ([% 16d10 +32 %])"
  poise="54"
  stability="×3"
  speed="[= 6 stride =]"
  str="18"
  dex="12"
  con="14"
  wis="12"
  cha="8"
  senses="darkvision [= 12 stride =]"
  lethality="8"
  xp="3,900">

## Traits

<Trait>

#### Brood Link

The mother knows the location of every drone.

</Trait>

<Statlet
  kind="creature"
  size="Small"
  type="Aberration"
  defence="13"
  deflect="1"
  dodge="2"
  hitPoints="20 ([% 4d6 +6 %])"
  speed="[= 8 stride =], fly [= 8 stride =]"
  str="8"
  dex="16"
  con="12"
  wis="10"
  cha="4"
  resistances="Poison">

##### Drone

<Attack accuracy="+5" reach="[= 1 stride =]">

###### Sting

On a hit, **5 ([% 1d4 +3 poison %])**.

</Attack>

<Trait>

###### Deathburst

When reduced to 0 HP, creatures within [= 1 stride =] take [% 1d6 chemical %].

</Trait>

</Statlet>

---

<Statlet
  kind="object"
  defence="12"
  hitPoints="60"
  damageThreshold="10"
  immunities="Poison, Psychic">

##### Wax Comb

<Trait>

###### Sticky

A creature that touches the comb is restrained until it succeeds on a DC 14 Strength save.

</Trait>

</Statlet>

## Actions

<Attack accuracy="+8" reach="[= 1 stride =]">

#### Bite

On a hit, 12 ([% 2d8 +4 piercing %]).

</Attack>

<Action>

#### Swarm Call

Every drone within [= 12 stride =] moves up to its speed.

</Action>

## Minor Actions

<Action>

#### Skitter

The mother moves [= 2 stride =] without provoking.

</Action>

## Deeds

### Act

- **Overrun (Costs 1 Deed).** The mother moves up to her speed through creatures.

</Monster>
`;

describe('projectMonster — statlets', () => {
  it('should keep features written after a statlet on the sheet creature, not the statlet', () => {
    const [mother, drone] = read(SHEET, PATH, sharedData) as Array<{
      title: string;
      features: Array<{ name: string; heading?: string }>;
    }>;
    expect(mother.features.map((f) => f.name)).toEqual(
      expect.arrayContaining(['Brood Link', 'Bite', 'Swarm Call', 'Skitter', 'Overrun']),
    );
    expect(drone.features.map((f) => f.name)).toEqual(['Sting', 'Deathburst']);
  });

  it('should carry the rendered heading when it differs from the feature name', () => {
    const [mother] = read(SHEET, PATH, sharedData) as Array<{
      features: Array<{ name: string; heading?: string }>;
    }>;
    const deed = mother.features.find((f) => f.name === 'Overrun')!;
    expect(deed.heading).toBe('Overrun (Costs 1 Deed)');
    expect(mother.features.find((f) => f.name === 'Bite')!.heading).toBeUndefined();
  });

  it('should emit the creature, the quoted drone, and the object as three records', () => {
    const records = read(SHEET, PATH, sharedData) as Array<
      Record<string, unknown>
    >;
    expect(records.map((r) => r.subSlug)).toEqual([
      'hive-mother',
      'drone',
      'hive-wax-comb',
    ]);
    expect(records[2].kind).toBe('object');
    expect(records[2].link).toBe('/library/monsters/hive#wax-comb');
    expect(records[2].damageThreshold).toBe(10);
    expect((records[2].defence as { value: number }).value).toBe(12);
    expect(records[2].tags).toContain('meta:content:object');
  });

  it('should give the quoted drone its own tagged features with the group prefix stripped', () => {
    const [, drone] = read(SHEET, PATH, sharedData) as Array<{
      features: Array<{ name: string; trigger?: string; tags?: string[] }>;
    }>;
    const names = drone.features.map((f) => f.name);
    expect(names).toEqual(['Sting', 'Deathburst']);
    expect(drone.features[0].tags).toContain('damage:poison');
    expect(drone.features[1].tags).toContain('damage:chemical');
    expect(drone.features[1].tags).toContain('range:close');
  });

  it('should give the object its colon-labelled trait and no stat lines as features', () => {
    const [, , comb] = read(SHEET, PATH, sharedData) as Array<{
      features: Array<{ name: string }>;
    }>;
    expect(comb.features.map((f) => f.name)).toEqual(['Sticky']);
  });

  it('should keep the parent creature features to its own blocks', () => {
    const [mother] = read(SHEET, PATH, sharedData) as Array<{
      features: Array<{ name: string }>;
    }>;
    expect(mother.features.map((f) => f.name)).toEqual(['Brood Link', 'Bite', 'Swarm Call', 'Skitter', 'Overrun']);
  });

  it('should roll every sub-record tag up into the parent, and not the reverse', () => {
    const [mother, drone, comb] = read(
      SHEET,
      PATH,
      sharedData,
    ) as Array<{ tags: string[] }>;
    const parent = new Set(mother.tags);
    for (const t of [...drone.tags, ...comb.tags]) {
      if (/^(meta|rarity):/.test(t)) continue;
      expect(parent.has(t)).toBe(true);
    }
    expect(mother.tags).toContain('size:small');
    expect(drone.tags).not.toContain('size:large');
  });

  it('should not roll meta or rarity tags up into the parent', () => {
    const [mother] = read(SHEET, PATH, sharedData) as Array<{
      tags: string[];
    }>;
    expect(mother.tags).not.toContain('meta:content:object');
    expect(mother.tags.filter((t) => t.startsWith('rarity:'))).toEqual([
      'rarity:rare',
    ]);
  });

  it('should strip working fields from the emitted records', () => {
    for (const r of read(SHEET, PATH, sharedData) as Array<
      Record<string, unknown>
    >) {
      expect(r).not.toHaveProperty('blockStart');
      expect(r).not.toHaveProperty('isObject');
    }
  });
});

describe('projectMonster — slot-form statlets', () => {
  const records = () =>
    read(SHEET, PATH, sharedData) as Array<Record<string, unknown>>;

  it('should emit the sheet creature, the creature statlet and the object statlet', () => {
    const [mother, drone, comb] = records();
    expect(records().map((r) => r.subSlug)).toEqual(['hive-mother', 'drone', 'hive-wax-comb']);
    expect(drone.link).toBe('/library/monsters/hive#drone');
    expect(drone.size).toBe('small');
    expect(drone.defence).toMatchObject({ value: 13, deflect: '1', dodge: '2' });
    expect(drone.scores).toMatchObject({ dex: 16, cha: 4 });
    expect(comb.kind).toBe('object');
    expect(comb.damageThreshold).toBe(10);
    expect(mother.title).toBe('Hive Mother');
  });

  it('should read Poise and Stability off the sheet creature as written', () => {
    const [mother, drone] = records();
    expect(mother.poise).toBe('54');
    expect(mother.stability).toBe('×3');
    expect(drone.poise).toBeUndefined();
  });

  it('should give each statlet its own features and keep them off the sheet creature', () => {
    const [mother, drone, comb] = records() as Array<{ features: Array<{ name: string }> }>;
    expect(drone.features.map((f) => f.name)).toEqual(['Sting', 'Deathburst']);
    expect(comb.features.map((f) => f.name)).toEqual(['Sticky']);
    expect(mother.features.map((f) => f.name)).toEqual(['Brood Link', 'Bite', 'Swarm Call', 'Skitter', 'Overrun']);
  });
});
