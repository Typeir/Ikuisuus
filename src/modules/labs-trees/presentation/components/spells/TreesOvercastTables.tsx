/**
 * @fileoverview Named Overcast table, written-Overcast rule table and tier chart of the labs casting page.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesOvercastTables
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import { grown, nativeByLevel } from '../../../domain/spells/castingRules';
import { DEFAULT_KNOBS } from '../../../domain/spells/model';
import { namedModes, writtenRotes } from '../../../domain/spells/overcasts';
import { barGrowth } from '../../../domain/spells/sizing';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { coloured, ladder, type ChartLabels } from './TreesCastingCharts';
import { ruleRows, ruleTable } from './TreesCastingSweep';
import { num } from './TreesCastingTables';

/**
 * Props of a table held against the damage fit.
 *
 * @property {string} pace - Character levels per spell level.
 * @property {string} written - Character levels per written spell level.
 * @property {string} [peer] - Peer in the `parseTargets` format whose growth is the bar, the damage fit when absent.
 */
export interface TreesFitProps {
  pace: string;
  written: string;
  peer?: string;
}

/**
 * Props of the written-Overcast rule table.
 *
 * @property {string} top - Highest stored level.
 * @property {string} label - Text of the step gain cell.
 */
export interface TreesWrittenRulesProps extends TreesFitProps {
  top: string;
  label: string;
}

/**
 * Props of the tier chart.
 *
 * @property {string} top - Highest tier.
 * @property {string} names - Names of the spells-only and with-modes lines, joined by `;`.
 * @property {string} written - Character levels per written spell level.
 */
export interface TreesTierChartProps extends ChartLabels {
  top: string;
  names: string;
  written: string;
}

/**
 * Renders every named Overcast mode with damage against its spell and its tier.
 *
 * @param {TreesFitProps} props - Pace of the fit.
 * @returns {React.ReactElement} Named Overcast table.
 */
export const TreesNamedOvercasts = ({
  pace,
  written,
  peer,
}: TreesFitProps): React.ReactElement => {
  const { spells, overcasts } = loadTreesCorpus();
  const native = nativeByLevel(spells, DEFAULT_KNOBS);
  const growth = barGrowth(spells, DEFAULT_KNOBS, Number(pace), peer);
  return (
    <Table>
      <thead>
        <tr>
          <th>Spell</th>
          <th>Mode</th>
          {[
            'Opens at, as written',
            'Spell tier',
            'Mode tier',
            'Spell cast',
            'Mode cast',
            peer
              ? 'Spell cast grown with the peer'
              : 'Spell cast grown by the fit',
            'Typical cast of the mode tier',
          ].map((h) => (
            <th key={h} className={NUM_CELL}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {namedModes(spells, overcasts, DEFAULT_KNOBS, Number(written)).map(
          (m) => (
            <tr key={`${m.spell}${m.name}`}>
              <td>{m.spell}</td>
              <td>{m.name}</td>
              {[
                m.from,
                m.ownTier,
                m.tier,
                num(m.own),
                num(m.perCast),
                num(m.own * grown(growth, m.ownTier, m.tier)),
                num(native[m.tier]),
              ].map((c, i) => (
                <td key={i} className={NUM_CELL}>
                  {c}
                </td>
              ))}
            </tr>
          ),
        )}
      </tbody>
    </Table>
  );
};

/**
 * Renders the counterexample search with the Overcast each spell text writes.
 *
 * @param {TreesWrittenRulesProps} props - Top level, pace and gain label.
 * @returns {React.ReactElement} Rule table.
 */
export const TreesWrittenRules = ({
  top,
  pace,
  written,
  label,
  peer,
}: TreesWrittenRulesProps): React.ReactElement => {
  const { spells, overcasts } = loadTreesCorpus();
  return ruleTable(
    ruleRows(
      writtenRotes(spells, overcasts, DEFAULT_KNOBS, Number(written)),
      label,
      barGrowth(spells, DEFAULT_KNOBS, Number(pace), peer),
      Number(top),
    ),
  );
};

/**
 * Renders the typical cast of each tier with and without the named modes.
 *
 * @param {TreesTierChartProps} props - Top tier, line names and labels.
 * @returns {React.ReactElement} Tier chart.
 */
export const TreesTierChart = ({
  top,
  names,
  written,
  ...labels
}: TreesTierChartProps): React.ReactElement => {
  const { spells, overcasts } = loadTreesCorpus();
  const tiers = Array.from({ length: Number(top) }, (_, i) => i + 1);
  const plain = nativeByLevel(spells, DEFAULT_KNOBS);
  const moded = nativeByLevel(
    spells,
    DEFAULT_KNOBS,
    namedModes(spells, overcasts, DEFAULT_KNOBS, Number(written)),
  );
  const [spellsOnly, withModes] = names.split(';');
  return ladder({
    categories: tiers.map(String),
    format: 'num0',
    ...labels,
    lines: coloured([
      { name: spellsOnly, values: tiers.map((t) => plain[t]) },
      { name: withModes, values: tiers.map((t) => moded[t]) },
    ]),
  });
};
