/**
 * @fileoverview Tests each sentence template on sentences of the corpus.
 *
 * @module tests/unit/src/lib/rules-grammar/index.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { readProse, type ClauseBody } from '@/lib/rules-grammar';
import { describe, expect, it } from 'vitest';
import { prose, VOCABULARY } from './proseFixture';

/**
 * Reads the one sentence of a source.
 *
 * @param {string} source - Sentence
 * @param {boolean} [overcast] - Whether it stands in an `<Overcast>`
 * @returns {ClauseBody | null} Clause
 */
function read(source: string, overcast = false): ClauseBody | null {
  const sentences = readProse(prose(source), VOCABULARY, overcast);
  expect(sentences).toHaveLength(1);
  return sentences[0].clause;
}

describe('save templates', () => {
  it('reads targets, a shape and a stat', () => {
    expect(read('Each creature of your choice in the area saves CON.')).toEqual(
      expect.objectContaining({
        rule: 'save',
        stat: 'con',
        targets: 'Each creature of your choice in the area',
      }),
    );
  });

  it('reads a difficulty', () => {
    expect(
      read('The target saves WIS against DC 10 + STR + TB.'),
    ).toMatchObject({ rule: 'save', stat: 'wis', dc: '10 + STR + TB' });
  });

  it('reads a halved damage', () => {
    expect(
      read('Everything in the area saves DEX, halving [% 2d8 fire %].'),
    ).toMatchObject({
      stat: 'dex',
      outcome: {
        kind: 'halving',
        effect: { damage: [{ dice: '2d8', types: ['fire'] }] },
      },
    });
  });

  it('reads damage taken', () => {
    expect(read('Targets save CON, taking [% 1d6 poison %].')).toMatchObject({
      outcome: { kind: 'taking', effect: { damage: [{ types: ['poison'] }] } },
    });
  });

  it('reads a participle', () => {
    expect(read('Targets save DEX, moving outside it.')).toMatchObject({
      outcome: { kind: 'participle', effect: { text: 'moving outside it' } },
    });
  });

  it('reads a condition behind `or`', () => {
    expect(
      read(
        'When an attacker misses you with a melee attack, they save STR or are [# kw:condition:prone #].',
      ),
    ).toMatchObject({
      targets: 'they',
      lead: { text: 'When an attacker misses you with a melee attack' },
      outcome: { kind: 'or', effect: { conditions: ['prone'] } },
    });
  });

  it('reads a new subject behind `or`', () => {
    expect(
      read(
        'Whenever a creature hits you, the attacker saves CHA, or the attack misses instead.',
      ),
    ).toMatchObject({
      stat: 'cha',
      outcome: { effect: { text: 'the attack misses instead' } },
    });
  });

  it('reads a condition inside the save', () => {
    expect(
      read(
        'Targets save WIS, with advantage if you are fighting them, or are [# kw:condition:charmed #].',
      ),
    ).toMatchObject({
      stat: 'wis',
      condition: { text: 'with advantage if you are fighting them' },
      outcome: { kind: 'or', effect: { conditions: ['charmed'] } },
    });
  });

  it('reads a save with no subject', () => {
    expect(
      read('Each dawn, save CON against DC 20 or take [% 8d10 dark %].'),
    ).toMatchObject({ stat: 'con', dc: '20', lead: { text: 'Each dawn' } });
  });

  it('keeps the condition the targets already have apart', () => {
    expect(
      read('A creature [# kw:condition:grappled #] by you saves STR.'),
    ).toMatchObject({ having: ['grappled'] });
  });
});

describe('templates beside the save', () => {
  it('reads failing targets', () => {
    expect(
      read('Failing targets are [# kw:condition:blinded #] for 1 minute.'),
    ).toMatchObject({ rule: 'failing', effect: { conditions: ['blinded'] } });
  });

  it('reads saving targets', () => {
    expect(
      read('Saving targets take half as much damage and are not blinded.'),
    ).toMatchObject({ rule: 'saving', effect: { conditions: [] } });
  });

  it('reads a brief effect', () => {
    expect(
      read('You are [# kw:condition:charmed #] [# kw:briefly #].'),
    ).toMatchObject({
      rule: 'briefly',
      effect: { brief: true, conditions: ['charmed'] },
    });
  });

  it('reads a resist with a stat at advantage', () => {
    expect(
      read('They can [# kw:resist #] Wisdom at advantage.'),
    ).toMatchObject({ rule: 'resist', stat: 'wis', advantage: true });
  });

  it('reads a bonus and a penalty', () => {
    expect(
      read('Targets gain a bonus [% 1d4 %] to attacks and saves.'),
    ).toMatchObject({ rule: 'adjustment', sign: 'bonus', dice: '1d4' });
    expect(
      read('Creatures gain a penalty [% 1d4 %] to attacks against you.'),
    ).toMatchObject({ sign: 'penalty', targets: 'Creatures' });
  });

  it('reads a sway and a chance', () => {
    expect(
      read(
        'When targets succeed on an attack, check or save, you can chance the roll.',
      ),
    ).toMatchObject({ rule: 'sway', verb: 'chance' });
    expect(
      read(
        'When you fail an ability check, you may expend a use of Second Wind to sway a bonus of 1d10.',
      ),
    ).toMatchObject({ rule: 'sway', verb: 'sway' });
  });
});

describe('overcast templates', () => {
  it.each([
    ['the spell gains [% 1d8 %] damage.', 'gain'],
    ['the damage increases by [% 1d8 %].', 'increase'],
    ['target one additional creature.', 'additional'],
    ['the spell carries five additional willing creatures.', 'additional'],
  ])('reads %s', (source, form) => {
    expect(read(source, true)).toMatchObject({ rule: 'overcast', form });
  });

  it('reads them only inside an overcast', () => {
    expect(read('the spell gains [% 1d8 %] damage.')).toBeNull();
  });
});

describe('terms a clause states', () => {
  it('starts the targets after the verb that makes them save', () => {
    expect(
      read(
        'Make a melee attack with your weapon that deals [% 10d12 +75 fire %] and causes targets to save STR or be hurled into the upper atmosphere.',
      ),
    ).toMatchObject({
      targets: 'targets',
      lead: { damage: [{ dice: '10d12', types: ['fire'] }] },
    });
  });

  it('keeps a condition the target already has apart', () => {
    expect(
      read(
        'If they were already [# kw:condition:frightened #], they instead become [# kw:condition:prone #] [# kw:briefly #].',
      ),
    ).toMatchObject({
      effect: { conditions: ['prone'], having: ['frightened'] },
    });
  });

  it('gives a thing no condition', () => {
    const clause = read(
      'A creature hit by a poisoned weapon or ammunition saves CON against DC 10 or takes [% 1d4 poison %].',
    );
    expect(clause).toMatchObject({ rule: 'save', stat: 'con' });
    expect(clause).not.toHaveProperty('having');
  });

  it('keeps the dice of a damage type written after them', () => {
    expect(read('the damage gains [% 1d4 %] psychic.', true)).toMatchObject({
      effect: { damage: [{ dice: '1d4', types: ['psychic'] }] },
    });
  });

  it('reads a type after an attribute that is added', () => {
    expect(
      read('Everything in the line saves STR, halving Martial Arts die + WIS bludgeoning.'),
    ).toMatchObject({
      outcome: { effect: { damage: [{ types: ['bludgeoning'] }] } },
    });
  });

  it('gives no clause for growth that is denied', () => {
    expect(
      read('The bonus does not increase the quality of the output further.', true),
    ).toBeNull();
  });
});

describe('sentences no template covers', () => {
  it.each([
    'They cannot take reactions unless they save WIS against DC 12.',
    'As a Major Action a convulsing creature can save WIS to stop it.',
    'Save CON against DC 10 to kill the creature.',
    'You have advantage on saves.',
  ])('gives no clause for %s', (source) => {
    expect(read(source)).toBeNull();
  });
});
