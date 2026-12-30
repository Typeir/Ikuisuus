/**
 * @fileoverview Tests the compile of one file to its golden record.
 *
 * @module tests/unit/scripts/metadata/golden/compileGolden.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  compileGolden,
  GoldenError,
  readGolden,
} from '@scripts/metadata/golden/compileGolden';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from './goldenFixture';

const BROKEN = '---\nsource: Test\n---\n\n# Broken\n\n<Spell level="1">\n\nText.\n';
const UNKNOWN = '# Odd\n\n<Spell level="1"\n  flavour="odd">\n\nText.\n\n</Spell>\n';

describe('compileGolden', () => {
  it('reads the frontmatter, the slug and the host slots', () => {
    const record = golden(
      '---\nsource: Test\n---\n\n# Bolt\n\n<Spell level="1" range="[= 6 stride =]">\n\nText.\n\n</Spell>\n',
    );
    expect(record).toMatchObject({
      kind: 'spell',
      slug: 'test',
      frontmatter: { source: 'Test' },
      slots: {
        level: { text: '1' },
        range: {
          text: '[= 6 stride =]',
          units: [{ value: 6, unit: 'stride' }],
        },
      },
    });
  });

  it('names the line of a source that does not compile', () => {
    expect(() =>
      readGolden(BROKEN, 'a/broken.spell.mdx', SHARED_DATA, { kind: 'spell' }),
    ).toThrow(/^a\/broken\.spell\.mdx:\d+ /);
  });

  it('names the line of an unknown slot', () => {
    expect(() =>
      readGolden(UNKNOWN, 'a/odd.spell.mdx', SHARED_DATA, { kind: 'spell' }),
    ).toThrow('a/odd.spell.mdx:4 <Spell> has no slot "flavour"');
  });

  it('reads a broken draft as plain markdown when lenient', () => {
    const { record, problems } = compileGolden(
      BROKEN,
      'a/broken.spell.mdx',
      SHARED_DATA,
      { kind: 'spell', lenient: true },
    );
    expect(problems).toHaveLength(1);
    expect(record.blocks[0].heading?.text).toBe('Broken');
  });

  it('carries every fault in one error', () => {
    const error = new GoldenError('f', [
      { line: 1, message: 'a' },
      { line: 2, message: 'b' },
    ]);
    expect(error.message).toBe('f:1 a\nf:2 b');
  });
});
