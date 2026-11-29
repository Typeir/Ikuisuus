/**
 * @fileoverview Tests for the JSX tag stripper.
 *
 * @module tests/unit/src/lib/md/stripJsxTags.test
 */
import { describe, expect, it } from 'vitest';

import { stripJsxTags } from '@/lib/md/stripJsxTags';

describe('stripJsxTags', () => {
  it('leaves plain prose alone', () => {
    expect(stripJsxTags('A choking shadow sinks in.')).toBe(
      'A choking shadow sinks in.',
    );
  });

  it('removes a self-closing tag on one line', () => {
    expect(stripJsxTags("<Image src='/a.webp' alt='A' />")).toBe('');
  });

  it('removes a tag whose attributes span several lines', () => {
    const mdx = [
      '<ParallaxBackdrop',
      "  src='/library/images/bloodlines/homunculus.bloodline.background.webp'",
      "  alt='Homunculus Backdrop'",
      '  opacity={0.15}',
      '/>',
      'Small, made things.',
    ].join('\n');

    expect(stripJsxTags(mdx)).toBe('\nSmall, made things.');
  });

  it('keeps the text between an opening and a closing tag', () => {
    expect(stripJsxTags('<Callout>Read this.</Callout>')).toBe('Read this.');
  });

  it('removes nested tags and keeps what they wrap', () => {
    const mdx = "<FloatedContainer side='right'>\n  <Image\n  src='/a.webp'\n  />\n</FloatedContainer>\nProse.";

    expect(stripJsxTags(mdx).replace(/\s+/g, ' ').trim()).toBe('Prose.');
  });

  it('is not fooled by a greater-than sign inside an expression or a string', () => {
    expect(stripJsxTags('<Roll when={(a) => a > 3} label="x > y" />after')).toBe(
      'after',
    );
  });

  it('leaves a less-than sign in prose as written', () => {
    expect(stripJsxTags('Costs < 5 coin and x<y.')).toBe(
      'Costs < 5 coin and x<y.',
    );
  });

  it('leaves an unclosed tag as written', () => {
    expect(stripJsxTags('<Image src="a"')).toBe('<Image src="a"');
  });

  it('strips lowercase HTML tags too', () => {
    expect(stripJsxTags('<span className="x">kept</span>')).toBe('kept');
  });
});
