/**
 * @fileoverview Parsing Utils Tests
 * @description Locale-aware reading time estimation.
 *
 * @module tests/unit/scripts/metadata/parsingUtils.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-15
 *
 * @requires vitest Testing framework
 */

import {
  calculateReadingTime,
  parseDescription,
} from '@scripts/metadata/parsingUtils';
import { describe, expect, it } from 'vitest';

const WORDS_400 = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');
const WORDS_40 = Array.from({ length: 40 }, (_, i) => `word${i}`).join(' ');

describe('calculateReadingTime', () => {
  it('formats English minutes by default', () => {
    expect(calculateReadingTime(WORDS_400)).toBe('2 min read');
  });

  it('formats English seconds under a minute', () => {
    expect(calculateReadingTime(WORDS_40)).toBe('12 sec read');
  });

  it('localizes label and speed for Finnish', () => {
    expect(calculateReadingTime(WORDS_400, 'fi')).toBe('3 min lukuaika');
    expect(calculateReadingTime(WORDS_40, 'fi')).toBe('15 s lukuaika');
  });

  it('localizes label and speed for Spanish', () => {
    expect(calculateReadingTime(WORDS_400, 'es')).toBe('2 min de lectura');
  });

  it('falls back to English for unknown locales', () => {
    expect(calculateReadingTime(WORDS_400, 'xx')).toBe('2 min read');
  });
});

describe('parseDescription', () => {
  it('returns the intro prose under the title', () => {
    expect(
      parseDescription('# Bane\n\nA choking shadow sinks in.\n\n## Effect\n\nMore.'),
    ).toBe('A choking shadow sinks in.');
  });

  it('ignores a component whose attributes span several lines', () => {
    const mdx = [
      '# Homunculus',
      '',
      '<ParallaxBackdrop',
      "  src='/library/images/character-creation/bloodlines/homunculus.bloodline.background.webp'",
      "  alt='Homunculus Backdrop'",
      '  opacity={0.15}',
      '/>',
      '',
      "<FloatedContainer side='right' width='60%'>",
      '  <Image',
      "  src='/library/images/character-creation/bloodlines/homunculus.bloodline.webp'",
      "  alt='Homunculus'",
      '  />',
      '</FloatedContainer>',
      '',
      'Small, made things with borrowed souls.',
      '',
      '## Traits',
    ].join('\n');

    const description = parseDescription(mdx);

    expect(description).toBe('Small, made things with borrowed souls.');
    expect(description).not.toContain('src=');
    expect(description).not.toContain('alt=');
  });

  it('is undefined when the intro holds only components', () => {
    expect(
      parseDescription("# X\n\n<Image\n  src='/a.webp'\n/>\n\n## Next\n\nText."),
    ).toBeUndefined();
  });
});
