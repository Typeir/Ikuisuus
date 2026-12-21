/**
 * @fileoverview Number flagged with an asterisk that shows its band across builds on hover.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesUrFuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-20
 */

import { FuzzTip } from '@/modules/labs-economy/presentation/charts/FuzzTip';
import { SvgTree } from '@/modules/labs-economy/presentation/charts/SvgTree';
import { urBandSvg, type UrBand } from '../../../domain/turns/urFuzz';
import { num } from '../spells/TreesCastingTables';
import { share } from './TreesTurnViews';

/**
 * Props of a flagged number.
 *
 * @property {string} value - Printed number.
 * @property {UrBand} band - Band of the spell across builds.
 */
export interface UrFuzzProps {
  value: string;
  band: UrBand;
}

/**
 * Renders a number, with an asterisk and a tooltip of its band when the spell is flagged.
 *
 * @param {UrFuzzProps} props - Printed number and band.
 * @returns {React.ReactElement} Plain or flagged number.
 */
export const UrFuzz = ({ value, band }: UrFuzzProps): React.ReactElement => {
  if (!band.flagged) return <>{value}</>;
  return (
    <FuzzTip
      text
      name={band.name}
      label={`${band.name}: ${value}, band across builds`}
      mark={`${value}*`}
      sub={`Total of the cast across the named builds, in Ur. The tick is the floor build. ${share(band.fuzz)} of it is AUr.`}
      foot={`Score ${share(band.lo / band.yard)} to ${share(band.hi / band.yard)}. ${band.by.map((p) => `${p.build} ${num(p.total)}`).join(', ')}.`}>
      <SvgTree node={urBandSvg(band)} />
    </FuzzTip>
  );
};
