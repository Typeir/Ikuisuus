/**
 * @fileoverview Makes a page of MDX with a compiler loaded on first use.
 * @module src/modules/library/infrastructure/compile/compileDynamic
 *
 * @author Typeir
 * @version 0.1.0
 * @since 2026-04-28
 */

import type { CompileOptions } from '../../domain/compileOptions';
import type { CompiledPage } from './compileStatic';

/**
 * Makes a page of a source, and loads the compiler only then.
 *
 * @param {CompileOptions} options - Source, components and page context
 * @returns {Promise<CompiledPage>} The page
 */
export async function compileDynamic(
  options: CompileOptions,
): Promise<CompiledPage> {
  const { compileStatic } = await import('./compileStatic');
  return compileStatic(options);
}
