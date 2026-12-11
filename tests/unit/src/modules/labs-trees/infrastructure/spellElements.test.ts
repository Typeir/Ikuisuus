/**
 * @fileoverview Unit tests for the spell element reader.
 *
 * @module tests/unit/src/modules/labs-trees/infrastructure/spellElements.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { parseMdxElements } from '@/modules/labs-trees/infrastructure/mdxElements';
import {
  readOvercast,
  readSpell,
  spellSlug,
} from '@/modules/labs-trees/infrastructure/spellElements';

const read = (source: string) => readSpell(parseMdxElements(source)[0]);

describe('spellSlug', () => {
  it('drops apostrophes and joins words with dashes', () => {
    expect(spellSlug("Anaximander's Gift / Two")).toBe('anaximanders-gift-two');
  });
});

describe('readSpell', () => {
  it('reads a lasting spell with side effects, list doubts and migration notes', () => {
    const r = read(`
<TierSpell catalogue={8} name="Breeze Barrier" level={3} lists="druid, strider" today={5} read={5} conf="medium" rank={34} role="defence" targets={3} rounds={5} dmg={13.5} defence="save STR" action="1 Major Action" maintained="concentration" reagent="none" compared="Brine Barrier (3rd)">
  A burst that stays at its anchor.
  <LastingDamage rounds={10} concentration rider={2} riderTo="weapon hits" perRound={4} roundTargets={2} roundDefence="attack" roundHalf onCast={13.5} castTargets={1} castDefence="save" castHalf other="wall" notes="placeholder" />
  <SideEffects weight="major" verdict="too_many" change={-2} effects="Projectiles miss">Worth more than its damage.</SideEffects>
  <ListDoubt list="strider">Odd fit.</ListDoubt>
  <Migration tags="slot-wording, no-list" dismissed="overcast-missing">Mentions slots.</Migration>
</TierSpell>`);
    expect(r.catalogue).toBe(8);
    expect(Object.keys(r.spell)).toEqual([
      'slug',
      'name',
      'level',
      'lists',
      'anchor',
      'read',
      'conf',
      'rank',
      'why',
      'compared',
      'role',
      'targets',
      'rounds',
      'dmg',
      'defence',
      'action',
      'maintained',
      'reagent',
      'list_fit',
      'migration',
      'mnotes',
      'ev',
      'side',
      'migration_dismissed',
    ]);
    expect(r.spell).toMatchObject({
      slug: 'breeze-barrier',
      lists: ['druid', 'strider'],
      anchor: 5,
      rank: 34,
      why: 'A burst that stays at its anchor.',
      list_fit: [{ list: 'strider', why: 'Odd fit.' }],
      migration: ['slot-wording', 'no-list'],
      mnotes: 'Mentions slots.',
      migration_dismissed: ['overcast-missing'],
      side: {
        weight: 'major',
        verdict: 'too_many',
        change: -2,
        effects: 'Projectiles miss',
        why: 'Worth more than its damage.',
      },
    });
    expect(r.spell.ev).toEqual({
      kind: 'sustained',
      dur: 10,
      conc: true,
      rider: 2,
      riderTo: 'weapon hits',
      rd: 4,
      rt: 2,
      rdef: 'attack',
      rhalf: true,
      fd: 13.5,
      ft: 1,
      fdef: 'save',
      fhalf: true,
      other: 'wall',
      notes: 'placeholder',
    });
  });

  it('reads an instant cantrip with an authored slug and no list', () => {
    const r =
      read(`<TierSpell catalogue={1} name="Silmä" slug="silmä" level={0} read={1} conf="low" role="utility" targets={1} rounds={1} action="1 Minor Action">
  Sees far.
  <InstantDamage onCast={3.5} castTargets={2} castDefence="none" />
</TierSpell>`);
    expect(r.spell).toMatchObject({
      slug: 'silmä',
      lists: [],
      anchor: null,
      rank: null,
      dmg: null,
      compared: '',
      defence: '',
      list_fit: [],
      migration: [],
      mnotes: '',
      migration_dismissed: [],
    });
    expect(r.spell.ev).toEqual({
      kind: 'instant',
      fd: 3.5,
      ft: 2,
      fdef: 'none',
      fhalf: false,
    });
    expect('side' in r.spell).toBe(false);
  });

  it('leaves out the damage inputs of a spell without damage', () => {
    const r = read(
      '<TierSpell catalogue={2} name="Calm" level={1} read={2} conf="high" role="control" targets={1} rounds={1} action="1 Major Action" />',
    );
    expect('ev' in r.spell).toBe(false);
    expect(() =>
      read(
        '<TierSpell catalogue={2} name="X" level={1} read={2} conf="odd" role="r" targets={1} rounds={1} action="a" />',
      ),
    ).toThrow('high | medium | low');
  });
});

describe('readOvercast', () => {
  it('reads the step and keeps only the modes that deal damage', () => {
    const [el] = parseMdxElements(`
<SpellOvercast spell="Excision" step={4.5}>
  <OvercastMode name="Hollowing" from={6}>
    <InstantDamage onCast={36} castTargets={3} castDefence="save" castHalf />
  </OvercastMode>
  <OvercastMode name="Husk" from={7} />
</SpellOvercast>`);
    expect(readOvercast(el)).toEqual({
      spell: 'Excision',
      step: 4.5,
      modes: [
        {
          name: 'Hollowing',
          from: 6,
          ev: { kind: 'instant', fd: 36, ft: 3, fdef: 'save', fhalf: true },
        },
      ],
    });
  });
});
