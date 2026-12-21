/**
 * @fileoverview Sheet, price steps, costs and affordability chart of one crafted item.
 *
 * @module modules/labs-economy/presentation/craft/CraftResult
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

'use client';

import { ladderChart } from '@/modules/labs-economy/domain/charts/ladder';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import type { CraftCatalogue } from '../../domain/craft/catalogue';
import { affordChart, affordOf, type CraftCost } from '../../domain/craft/cost';
import type { CraftSheet } from '../../domain/craft/sheet';
import { chartClass, SvgTree } from '../charts/SvgTree';
import { Money } from '../money/Money';
import styles from './craft.module.scss';

/**
 * Props of the result.
 *
 * @property {CraftCatalogue} catalogue - Catalogue.
 * @property {CraftSheet} sheet - Sheet of the item.
 * @property {CraftCost} cost - Price of the item.
 */
export interface CraftResultProps {
  catalogue: CraftCatalogue;
  sheet: CraftSheet;
  cost: CraftCost;
}

/**
 * Renders the sheet, the price and the levels each purse covers it.
 *
 * @param {CraftResultProps} props - Catalogue, sheet and price.
 * @returns {React.ReactElement} Result.
 */
export const CraftResult = ({
  catalogue,
  sheet,
  cost,
}: CraftResultProps): React.ReactElement => (
  <>
    <div className={styles.sheet}>
      <div>
        <h3 className={styles.name}>{sheet.name}</h3>
        <Table>
          <tbody>
            {[...sheet.facts, ['Craft DC', String(cost.dc)]].map(([k, v]) => (
              <tr key={k}>
                <th scope='row'>{k}</th>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </Table>
        <ul className={styles.list} aria-label='Effects'>
          {sheet.effects.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <ul className={styles.problems} aria-label='Broken rules'>
          {sheet.problems.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <div>
        <Table>
          <thead>
            <tr>
              <th scope='col'>Step</th>
              <th scope='col' className={NUM_CELL}>
                Price after it
              </th>
            </tr>
          </thead>
          <tbody>
            {cost.steps.map(([step, gp]) => (
              <tr key={step}>
                <th scope='row'>{step}</th>
                <td className={NUM_CELL}>
                  <Money gp={gp} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Table>
          <thead>
            <tr>
              <th scope='col'>Purse</th>
              <th scope='col' className={NUM_CELL}>
                Bought
              </th>
              <th scope='col' className={NUM_CELL}>
                Crafted
              </th>
              <th scope='col' className={NUM_CELL}>
                Gathered
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope='row'>Cost</th>
              {[cost.bought, cost.crafted, cost.gathered].map((gp, i) => (
                <td key={i} className={NUM_CELL}>
                  <Money gp={gp} />
                </td>
              ))}
            </tr>
            {affordOf(catalogue, cost).map((row) => (
              <tr key={row.purse}>
                <th scope='row'>{row.purse}, from level</th>
                {row.from.map((level, i) => (
                  <td key={i} className={NUM_CELL}>
                    {level ?? 'never'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
    <div className={chartClass('chart ladder')}>
      <SvgTree node={ladderChart(affordChart(catalogue, cost))} />
    </div>
  </>
);
