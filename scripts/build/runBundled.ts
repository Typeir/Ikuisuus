/**
 * @fileoverview Bundles a script to ESM and runs it.
 * @description `tsx` loads scripts as CommonJS and cannot load the ESM-only MDX compiler
 *
 * @module scripts/build/runBundled
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { build } from 'esbuild';
import path from 'path';
import { pathToFileURL } from 'url';

/** Directory that holds the generated bundles. */
const OUTPUT_DIR = '.mdx-plugins';

/**
 * Bundles a script, its dependencies left external.
 *
 * @param {string} entry - Script path from the project root
 * @returns {Promise<string>} Absolute path of the bundle
 */
export async function bundleScript(entry: string): Promise<string> {
  const outfile = path.resolve(
    OUTPUT_DIR,
    `${path.basename(entry, path.extname(entry))}.mjs`,
  );
  await build({
    entryPoints: [path.resolve(entry)],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    packages: 'external',
    tsconfig: 'tsconfig.scripts.json',
    logLevel: 'warning',
  });
  return outfile;
}

/**
 * Bundles a script and runs its `run` export.
 *
 * @param {string} entry - Script path from the project root
 * @param {string[]} args - Arguments of the script
 * @returns {Promise<void>} Resolves when the script is done
 */
export async function runBundled(entry: string, args: string[]): Promise<void> {
  const outfile = await bundleScript(entry);
  const script = (await import(pathToFileURL(outfile).href)) as {
    run: (args: string[]) => Promise<void>;
  };
  await script.run(args);
}
