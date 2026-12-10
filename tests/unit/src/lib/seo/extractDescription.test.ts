/**
 * @fileoverview Tests for the MDX prose description extractor.
 *
 * @module tests/unit/src/lib/seo/extractDescription.test
 */
import { extractDescriptionFromMdx } from '@/lib/seo/extractDescription';
import { describe, expect, it } from 'vitest';

describe('extractDescriptionFromMdx', () => {
  it('extracts the first prose paragraph that meets the minimum length', () => {
    const content =
      '# Title\n\nA first paragraph of prose content that is long enough to qualify.\n\n## Section\n\nMore content here.';
    expect(extractDescriptionFromMdx(content)).toBe(
      'A first paragraph of prose content that is long enough to qualify.',
    );
  });

  it('skips heading lines', () => {
    const content =
      '# Title\n\n## Subtitle\n\nActual prose paragraph that is certainly long enough to be included here.';
    const result = extractDescriptionFromMdx(content);
    expect(result).toContain('Actual prose paragraph');
  });

  it('splits paragraphs in a file with CRLF line endings', () => {
    const content =
      '# Alchemy\r\n\r\nAlchemy is the trade of transformation, glassware and reagents.\r\n\r\nMore.';
    expect(extractDescriptionFromMdx(content)).toBe(
      'Alchemy is the trade of transformation, glassware and reagents.',
    );
  });

  it('skips an MDX comment line', () => {
    const content =
      '{/* paw:gate:content-format:spell-missing-blockquote-stat-block ignore */}\n\n# Bard Spell List\n\nThe following spells are available to Bards as they gain levels.';
    expect(extractDescriptionFromMdx(content)).toBe(
      'The following spells are available to Bards as they gain levels.',
    );
  });

  it('skips a component whose attributes span several lines', () => {
    const content = [
      '# Homunculus',
      '',
      '<ParallaxBackdrop',
      "  src='/library/images/character-creation/bloodlines/homunculus.bloodline.background.webp'",
      "  alt='Homunculus Backdrop'",
      '  opacity={0.15}',
      '/>',
      '',
      'Small, made things that carry a borrowed soul inside a body of clay.',
    ].join('\n');

    const result = extractDescriptionFromMdx(content);

    expect(result).toBe(
      'Small, made things that carry a borrowed soul inside a body of clay.',
    );
    expect(result).not.toContain('src=');
  });

  it('skips JSX component lines', () => {
    const content =
      '<Image src="/test.webp" alt="test" />\n\nProse paragraph with enough content to pass the length check here.';
    expect(extractDescriptionFromMdx(content)).toContain('Prose paragraph');
  });

  it('strips YAML frontmatter before extracting', () => {
    const content =
      '---\ntitle: Test\n---\n\nProse paragraph with enough content to pass the minimum length threshold for extraction.';
    const result = extractDescriptionFromMdx(content);
    expect(result).not.toContain('title:');
    expect(result).toContain('Prose paragraph');
  });

  it('reduces markdown and shortcodes to plain text', () => {
    const content =
      '# Torch\n\nA **torch** sheds light in a [= 4 stride;ADJ =] radius and leaves you [# kw:condition:Prone #], see [Light](/rules/light).';
    expect(extractDescriptionFromMdx(content)).toBe(
      'A torch sheds light in a 4 stride radius and leaves you Prone, see Light.',
    );
  });

  it('drops a heading that has no blank line before its prose', () => {
    const content =
      '#### Charge\nThe Spinning Mule can only make attacks as part of a charge.';
    expect(extractDescriptionFromMdx(content)).toBe(
      'The Spinning Mule can only make attacks as part of a charge.',
    );
  });

  it('returns null for a stub that holds only a comment and a heading', () => {
    const content =
      '{/* paw:gate:content-format:missing-h1 ignore */}\n# WIP\n';
    expect(extractDescriptionFromMdx(content)).toBeNull();
  });

  it('measures the length limit on the plain text', () => {
    const content = `# Title\n\n**${'A'.repeat(158)}**`;
    expect(extractDescriptionFromMdx(content)).toBe('A'.repeat(158));
  });

  it('truncates descriptions exceeding 160 characters', () => {
    const long = 'A'.repeat(200);
    const content = `# Title\n\n${long}`;
    const result = extractDescriptionFromMdx(content);
    expect(result?.length).toBeLessThanOrEqual(160);
    expect(result?.endsWith('...')).toBe(true);
  });

  it('returns null when no prose paragraph is found', () => {
    const content = '# Title\n\n## Subtitle\n\n---\n';
    expect(extractDescriptionFromMdx(content)).toBeNull();
  });

  it('extracts description from heirloom-style MDX with JSX components at top', () => {
    const content = [
      '# Dreaded Defender',
      '',
      "<ParallaxBackdrop src='/library/images/heirlooms/dreaded-defender-background.webp' />",
      '',
      "<FloatedContainer side='right' width='50%'>",
      "  <Image src='/library/images/heirlooms/dreaded-defender.webp' alt='Dreaded Defender' />",
      '</FloatedContainer>',
      '',
      '_Legendary (requires attunement)_',
      '',
      'A dense, blackened medallion of an unknown alloy, warm to the touch and heavy far beyond its size.',
    ].join('\n');
    const result = extractDescriptionFromMdx(content);
    expect(result).toContain('dense, blackened medallion');
  });
});
