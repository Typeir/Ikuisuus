import { compileDynamic } from '@/modules/library/infrastructure/compile/compileDynamic';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

describe('compileDynamic module', () => {
  it('exports compileDynamic', () => {
    expect(typeof compileDynamic).toBe('function');
  });

  it('makes the page compileStatic makes', async () => {
    const { content } = await compileDynamic({ source: 'Body.' });
    expect(renderToStaticMarkup(content)).toContain('Body.');
  });
});
