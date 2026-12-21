/**
 * @fileoverview Interactive crafting bench, from the choice of parts to the price of the item.
 *
 * @module modules/labs-economy/presentation/craft/CraftWorkbench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

'use client';

import { useState } from 'react';

import {
  artsOf,
  firstChoice,
  listOf,
  withChassis,
  withKind,
  withSize,
  type CraftCatalogue,
  type CraftChoice,
} from '../../domain/craft/catalogue';
import { costOf } from '../../domain/craft/cost';
import { heirloomOf } from '../../domain/craft/heirloom';
import { sheetOf } from '../../domain/craft/sheet';
import { CraftHeirloom } from './CraftHeirloom';
import { CraftPick } from './CraftPick';
import { CraftResult } from './CraftResult';
import styles from './craft.module.scss';

/**
 * Props of the workbench.
 *
 * @property {CraftCatalogue} catalogue - Everything the bench chooses from.
 */
export interface CraftWorkbenchProps {
  catalogue: CraftCatalogue;
}

/**
 * Label of a jewel that is not socketed.
 *
 * @constant NONE
 * @type {string}
 */
const NONE: string = 'none';

/**
 * Renders the pick rows of an item and its result.
 *
 * @param {CraftWorkbenchProps} props - Catalogue.
 * @returns {React.ReactElement} Workbench.
 */
export const CraftWorkbench = ({
  catalogue: c,
}: CraftWorkbenchProps): React.ReactElement => {
  const [choice, setChoice] = useState<CraftChoice>(() => firstChoice(c));
  const one =
    (f: (value: string) => CraftChoice) =>
    (next: readonly string[]): void =>
      next.slice(0, 1).forEach((value) => setChoice(f(value)));
  const raised = c.rungs.filter((r) => r.step > 0);
  const levels = ['0', ...raised.map((r) => String(r.step))];
  const qualities = [NONE, ...raised.map((r) => r.name)];
  const open = c.arts
    .filter((a) => a.name === choice.art)
    .flatMap((a) => listOf(a.attributes));
  const sheet = sheetOf(c, choice);
  const cost = costOf(c, choice, sheet);
  const parts =
    choice.kind === 'weapon' ? (
      <>
        <CraftPick
          label='Chassis'
          items={c.chassis.map((x) => x.name)}
          value={[choice.chassis]}
          onChange={one((v) => withChassis(c, choice, v))}
        />
        <CraftPick
          label='Art'
          items={artsOf(c, choice.chassis).map((a) => a.name)}
          value={[choice.art]}
          onChange={one((v) => ({ ...choice, art: v, attributes: [] }))}
        />
        <CraftPick
          label='Attributes'
          items={open}
          value={choice.attributes}
          multiple
          onChange={(next) => setChoice({ ...choice, attributes: [...next] })}
        />
      </>
    ) : (
      <CraftPick
        label='Pattern'
        items={c.armours.map((a) => a.name)}
        value={[choice.armour]}
        onChange={one((v) => ({ ...choice, armour: v }))}
      />
    );
  return (
    <div className={styles.bench}>
      <div className={styles.controls}>
        <CraftPick
          label='Item'
          items={['weapon', 'armour']}
          value={[choice.kind]}
          onChange={one((v) =>
            withKind(choice, v === 'armour' ? 'armour' : 'weapon'),
          )}
        />
        {parts}
        <CraftPick
          label='Quality'
          items={c.rungs.map((r) => r.name)}
          value={[choice.rung]}
          onChange={one((v) => ({ ...choice, rung: v }))}
        />
        <p className={styles.group}>Enchantments, by level</p>
        {c.enchants
          .filter((e) => e.on === choice.kind)
          .map((e) => (
            <CraftPick
              key={e.name}
              label={e.name}
              items={levels}
              value={[String(choice.enchants[e.name] ?? 0)]}
              onChange={one((v) =>
                withSize(choice, 'enchants', e.name, Number(v)),
              )}
            />
          ))}
        <p className={styles.group}>Jewels, by quality</p>
        {c.gems
          .filter((g) => g.on === choice.kind)
          .map((g) => (
            <CraftPick
              key={g.name}
              label={`${g.name} <${g.aspect}>`}
              items={qualities}
              value={[qualities[choice.gems[g.name] ?? 0]]}
              onChange={one((v) =>
                withSize(choice, 'gems', g.name, qualities.indexOf(v)),
              )}
            />
          ))}
      </div>
      <CraftResult catalogue={c} sheet={sheet} cost={cost} />
      <CraftHeirloom
        heirloom={heirloomOf(c, choice, sheet, cost.bought)}
        gp={cost.bought}
      />
    </div>
  );
};
