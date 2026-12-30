/**
 * @fileoverview Tests the specialization projection.
 *
 * @module tests/unit/scripts/metadata/generateSpecializationMetadata.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { projectSpecialization } from '@scripts/metadata/generateSpecializationMetadata';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from './golden/goldenFixture';

const PAGE = `# Path of Rime

_Cold and patient_

You keep the frost.

<Specialization vocation="warrior">

<Feature level="3">

## Frost Step

Everything in the [= 2 stride =] sphere saves DEX, taking [% 2d6 fire %] damage.

</Feature>

</Specialization>
`;

describe('projectSpecialization', () => {
  const record = projectSpecialization(
    golden(PAGE, 'specialization'),
    'src/content/en/character-creation/vocations/warrior/test.specialization.mdx',
    SHARED_DATA,
  );

  it('reads the parent from the slot, and the type and flavor from the page', () => {
    expect(record).toMatchObject({
      title: 'Path of Rime',
      vocation: 'warrior',
      specializationType: 'Path',
      flavor: 'Cold and patient',
      description: 'You keep the frost.',
      link: '/library/character-creation/vocations/warrior/test',
    });
  });

  it('gives a leveled feature its place and the tags of its clause', () => {
    const [feature] = record.features as Array<Record<string, unknown>>;
    expect(feature).toMatchObject({
      level: 3,
      name: 'Frost Step',
      heading: '3rd Level – Frost Step',
      startLine: 11,
      endLine: 13,
    });
    expect(feature.tags).toEqual(
      expect.arrayContaining(['save:dex', 'damage:fire']),
    );
  });
});
