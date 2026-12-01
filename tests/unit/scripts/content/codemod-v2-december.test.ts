/**
 * @fileoverview Tests the December rulings codemod.
 * @description Checks the skill rename, the dead level stubs, the resistance and Help rewrites and the run.
 * @module tests/unit/scripts/content/codemod-v2-december.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-12-01
 */

import { describe, expect, it } from 'vitest';
import {
  EDITS,
  STUB_HEADING,
  STUB_LINE,
  featureBlock,
  liveLevels,
  renameSkill,
  rewriteHelpRow,
  rewriteResistance,
  run,
  stubDeadLevels,
} from '../../../../scripts/content/codemod-v2-december.mjs';

/** Steel and strife rules folder. */
const RULES = 'src/content/en/rules/steel-and-strife';

/** Damage page path. */
const DAMAGE = `${RULES}/damage.rule.mdx`;

/** Actions page path. */
const ACTIONS = `${RULES}/actions-in-combat.rule.mdx`;

/** Attack alterations page path. */
const ALTERATIONS = `${RULES}/attack-alterations.rule.mdx`;

/** Probe vocation page path. */
const VOCATION = 'src/content/en/character-creation/vocations/probe/probe.vocation.mdx';

/** Probe page that names the skill. */
const SKILLS = 'src/content/en/rules/the-measure-of-the-self/abilities-and-skills.rule.mdx';

/** Old damage reduction bullet as the script expects it. */
const OLD_DR =
  '- **Damage reduction.** Subtracted from incoming damage of the stated scope, before resistance and vulnerability. Multiple sources of damage reduction add together. It cannot reduce damage below 0 unless the granting feature states a different minimum.';

/** Old Help bullets as the script expects them. */
const OLD_HELP = [
  '- You can lend your aid to another creature in the completion of a task.',
  '- The creature you aid gains advantage on the next ability check it makes to perform the task you are helping with, provided that it makes that check before the end of your round.',
  '- Alternatively, you can aid a friendly creature attacking a creature within [= 1 stride =] of you. If you do so, the first attack roll made against that target before the end of your round is made with advantage.',
].join('\n');

/** Old Help row of the actions table. */
const OLD_HELP_ROW = '| Help   | An ally gains advantage on the task you aid. |';

/** Old resistance section, heading to the Healing heading. */
const OLD_RESISTANCE = [
  '## Resistance and Vulnerability',
  '',
  'Resistance halves the damage. Vulnerability doubles it.',
  '',
  '---',
  '',
  '## Healing',
].join('\n');

/** Minimal damage page. */
const DAMAGE_PAGE = `# Damage\n\n${OLD_DR}\n\n${OLD_RESISTANCE}\n\nRest heals.\n`;

/** Minimal actions page. */
const ACTIONS_PAGE = `# Actions\n\n${OLD_HELP_ROW}\n\n## Help\n\n${OLD_HELP}\n\n## Hide\n\nHide.\n`;

/** Minimal attack alterations page. */
const ALTERATIONS_PAGE = '# Attack Alterations\n\n## Shove\n\nShove.\n\n---\n\n## Restrain\n\nRestrain.\n';

/** Minimal page that names the skill twice. */
const SKILLS_PAGE = '| Skill           |\n| --------------- |\n| Sleight of Hand |\n\nRoll Sleight of Hand.\n';

/**
 * Builds a feature block with a heading and one body line.
 *
 * @param {number} level - Level of the block.
 * @param {string} heading - Heading text.
 * @param {string} line - Body line.
 * @returns {string} Block text.
 */
function block(level: number, heading: string, line: string): string {
  return featureBlock(level, [`## ${heading}`, '', line]);
}

/**
 * Builds a stub block for a dead level.
 *
 * @param {number} level - Dead level.
 * @param {string[]} repeat - Lines after the stub line.
 * @returns {string} Block text.
 */
function stub(level: number, repeat: string[] = []): string {
  return featureBlock(level, [STUB_HEADING, '', STUB_LINE, ...repeat]);
}

/**
 * Joins a vocation page from a progression tag and blocks.
 *
 * @param {string} tag - Progression opening tag.
 * @param {string[]} blocks - Feature blocks.
 * @returns {string} Page text.
 */
function page(tag: string, blocks: string[]): string {
  return [`${tag}\n</Progression>`, ...blocks].join('\n\n') + '\n';
}

/** Feat block with the shared feat line. */
const FEAT_4 = block(4, 'Feat', 'At levels 4, 8, 12, and 16, take a feat.');

/** Level 1 feature. */
const ALPHA = block(1, 'Alpha', 'Alpha.');

/** Level 5 feature. */
const BETA = block(5, 'Beta', 'Beta.');

/** Level 7 feature. */
const GAMMA = block(7, 'Gamma', 'Gamma.');

/** Warrior-like probe vocation page. */
const WARRIOR_PAGE = page('<Progression feats="4, 6, 8, 12, 14, 16" specialization="7">', [ALPHA, FEAT_4, BETA, GAMMA]);

/** Kept feat block at level 6 with the repeat at 14. */
const KEPT_6 = featureBlock(6, [
  '## Feat',
  '',
  'You gain a **[feat of your choice](/character-creation/feats)**.',
  '',
  'You gain this feature again at level **14**.',
]);

describe('renameSkill', () => {
  it('renames the capitalised skill', () => {
    expect(renameSkill('Roll Sleight of Hand.')).toEqual({ text: 'Roll Legerdemain.', count: 1 });
  });

  it('keeps the table cell width', () => {
    const { text, count } = renameSkill('| Sleight of Hand |');
    expect(text).toBe('| Legerdemain     |');
    expect(text).toHaveLength('| Sleight of Hand |'.length);
    expect(count).toBe(1);
  });

  it('renames a lower-case skill check', () => {
    expect(renameSkill('Make a sleight of hand check.')).toEqual({ text: 'Make a Legerdemain check.', count: 1 });
  });

  it('leaves plain English and the spell alone', () => {
    const text = 'lockpicking, sleight of hand, or sleight-of-hand tricks and Mage Hand Legerdemain';
    expect(renameSkill(text)).toEqual({ text, count: 0 });
  });

  it('counts every replacement', () => {
    expect(renameSkill(SKILLS_PAGE + 'Then a sleight of hand check.').count).toBe(3);
  });
});

describe('liveLevels', () => {
  it.each([
    ['4, 6, 8, 12, 14, 16', [6, 14]],
    ['4, 8, 12, 16', []],
    ['4, 8, 12, 16, 19', [19]],
  ])('keeps the live levels of %s', (list, expected) => {
    expect(liveLevels(list)).toEqual(expected);
  });
});

describe('featureBlock', () => {
  it('wraps the body in a collapsible feature', () => {
    expect(featureBlock(6, ['## Feat', '', 'Body.'])).toBe(
      '<Feature collapsible level="6">\n\n## Feat\n\nBody.\n\n</Feature>',
    );
  });
});

describe('stubDeadLevels', () => {
  it('drops an all-dead feats prop and stubs the one feat block with a repeat line', () => {
    const text = page('<Progression casting="full" feats="4, 8, 12, 16" specialization="6">', [ALPHA, FEAT_4, BETA]);
    const result = stubDeadLevels(text);
    expect(result.text).toBe(
      page('<Progression casting="full" specialization="6">', [
        ALPHA,
        stub(4, ['', 'Repeat at levels **8, 12 and 16**.']),
        BETA,
      ]),
    );
    expect(result.stubs).toBe(1);
    expect(result.kept).toEqual([]);
  });

  it('keeps live feat levels and inserts their block before the first later feature', () => {
    const result = stubDeadLevels(WARRIOR_PAGE);
    expect(result.text).toBe(
      page('<Progression feats="6, 14" specialization="7">', [
        ALPHA,
        stub(4, ['', 'Repeat at levels **8, 12 and 16**.']),
        BETA,
        KEPT_6,
        GAMMA,
      ]),
    );
    expect(result.stubs).toBe(1);
    expect(result.kept).toEqual([6, 14]);
  });

  it('stubs separate feat blocks without repeat lines', () => {
    const feats = [4, 8, 12, 16].map((level) => block(level, 'Feat', 'Take a feat.'));
    const result = stubDeadLevels(page('<Progression feats="4, 8, 12, 16">', [ALPHA, ...feats]));
    expect(result.text).toBe(page('<Progression>', [ALPHA, ...[4, 8, 12, 16].map((level) => stub(level))]));
    expect(result.text).not.toContain('Repeat at');
    expect(result.stubs).toBe(4);
  });

  it('trims the prop and inserts nothing without a feat block', () => {
    const result = stubDeadLevels(page('<Progression casting="half" feats="4, 8, 12, 16, 19">', [ALPHA, BETA]));
    expect(result.text).toBe(page('<Progression casting="half" feats="19">', [ALPHA, BETA]));
    expect(result.stubs).toBe(0);
    expect(result.kept).toEqual([19]);
  });
});

describe('rewriteResistance', () => {
  it('replaces the section up to and including the Healing heading', () => {
    const after = rewriteResistance(DAMAGE_PAGE);
    expect(after).toContain('negative damage reduction');
    expect(after).not.toContain('halves');
    expect(after.split('## Healing')).toHaveLength(2);
    expect(after.split('## Resistance and Vulnerability')).toHaveLength(2);
    expect(after.endsWith('---\n\n## Healing\n\nRest heals.\n')).toBe(true);
  });

  it('throws without the section', () => {
    expect(() => rewriteResistance('# Damage\n\n## Healing\n')).toThrow('resistance section not found');
  });
});

describe('rewriteHelpRow', () => {
  it('rewrites the summary at the same cell width', () => {
    const after = rewriteHelpRow(OLD_HELP_ROW);
    expect(after).toBe('| Help   | You remove one condition from a creature.    |');
    expect(after).toHaveLength(OLD_HELP_ROW.length);
  });

  it('throws without the row', () => {
    expect(() => rewriteHelpRow('| Help   | Something else. |')).toThrow('Help row not found');
  });
});

describe('EDITS', () => {
  it('names a ruling and expects one match each', () => {
    for (const edit of EDITS) {
      expect(edit.ruling.length).toBeGreaterThan(0);
      expect(edit.count).toBe(1);
    }
  });
});

describe('run', () => {
  const pages: Record<string, string> = {
    [DAMAGE]: DAMAGE_PAGE,
    [ACTIONS]: ACTIONS_PAGE,
    [ALTERATIONS]: ALTERATIONS_PAGE,
    [VOCATION]: WARRIOR_PAGE,
    [SKILLS]: SKILLS_PAGE,
  };
  const read = (path: string): string => {
    const text = pages[path];
    if (text === undefined) {
      throw new Error(`unexpected read: ${path}`);
    }
    return text;
  };
  const result = run(Object.keys(pages), read);
  const after = (path: string): string => result.edits.find((edit) => edit.path === path)?.after ?? '';

  it('returns one rewrite per path with the original text', () => {
    expect(result.edits.map((edit) => edit.path)).toEqual(Object.keys(pages));
    for (const edit of result.edits) {
      expect(edit.before).toBe(pages[edit.path]);
    }
  });

  it('puts the toppling strike before Restrain', () => {
    const text = after(ALTERATIONS);
    expect(text).toContain('## Toppling Strike');
    expect(text.indexOf('## Toppling Strike')).toBeLessThan(text.indexOf('## Restrain'));
    expect(text.split('## Restrain')).toHaveLength(2);
  });

  it('replaces the Help bullets and row', () => {
    const text = after(ACTIONS);
    expect(text).toContain(
      '## Help\n\n- You remove one condition from a creature, whatever its source.\n- Against a condition with a count, you remove one point of it.\n\n## Hide',
    );
    expect(text).toContain('| Help   | You remove one condition from a creature.    |');
    expect(text).not.toContain('advantage');
  });

  it('rewrites damage reduction and the resistance section', () => {
    const text = after(DAMAGE);
    expect(text).not.toContain(OLD_DR);
    expect(text).toContain('[dice ladder]');
    expect(text).toContain('negative damage reduction');
    expect(text).not.toContain('halves');
  });

  it('renames the skill', () => {
    expect(after(SKILLS)).toBe('| Skill           |\n| --------------- |\n| Legerdemain     |\n\nRoll Legerdemain.\n');
    expect(result.renamed).toBe(2);
  });

  it('stubs the vocation and reports its kept levels', () => {
    expect(after(VOCATION)).toContain(stub(4, ['', 'Repeat at levels **8, 12 and 16**.']));
    expect(after(VOCATION)).toContain(`${KEPT_6}\n\n${GAMMA}`);
    expect(result.stubs).toBe(1);
    expect(result.kept).toEqual(['probe: 6, 14']);
  });
});
