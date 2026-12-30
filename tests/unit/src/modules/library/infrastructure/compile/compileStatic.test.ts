/**
 * @fileoverview Tests how a page is made from a source.
 *
 * @module tests/unit/src/modules/library/infrastructure/compile/compileStatic.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { compileStatic } from '@/modules/library/infrastructure/compile/compileStatic';
import {
  loadCompiledPage,
} from '@/modules/library/infrastructure/compile/pageStore';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/modules/library/infrastructure/compile/pageStore', () => ({
  loadCompiledPage: vi.fn(),
}));

/** Code of a stored page. */
const STORED =
  'const {jsx: _jsx} = arguments[0]; return { default: () => _jsx("b", {children: "stored"}) };';

/**
 * Renders a source.
 *
 * @param {string} source - Source
 * @returns {Promise<string>} Markup
 */
async function render(source: string): Promise<string> {
  return renderToStaticMarkup((await compileStatic({ source })).content);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(loadCompiledPage).mockReset();
});

describe('compileStatic module', () => {
  it('exports compileStatic', () => {
    expect(typeof compileStatic).toBe('function');
  });

  it('runs the stored page in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.mocked(loadCompiledPage).mockResolvedValue(STORED);
    await expect(render('Fresh.')).resolves.toBe('<b>stored</b>');
    expect(loadCompiledPage).toHaveBeenCalledWith('Fresh.', 'en');
  });

  it('compiles in production when no page is stored', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.mocked(loadCompiledPage).mockResolvedValue(null);
    await expect(render('Fresh.')).resolves.toContain('Fresh.');
  });

  it('compiles outside production, so an edited plugin shows', async () => {
    await expect(render('Fresh.')).resolves.toContain('Fresh.');
    expect(loadCompiledPage).not.toHaveBeenCalled();
  });

  it('gives the error of a source that does not compile', async () => {
    const page = await compileStatic({ source: '---\ntitle: A\n---\n\n<b>' });
    expect(page.error?.message).toContain('(5:1-5:4)');
    expect(page.frontmatter).toEqual({ title: 'A' });
  });
});
