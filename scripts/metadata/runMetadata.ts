/**
 * @fileoverview Command line entry of the metadata scripts.
 *
 * @module scripts/metadata/runMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { runBundled } from '../build/runBundled';

/** Script each command name runs. */
const SCRIPTS: Readonly<Record<string, string>> = {
  generate: 'scripts/metadata/generateMetadata.ts',
  features: 'scripts/metadata/generateFeatureMetadata.ts',
  coverage: 'scripts/metadata/golden/coverageCommand.ts',
  consistency: 'scripts/metadata/golden/consistencyCommand.ts',
};

const [command = '', ...args] = process.argv.slice(2);
const script = SCRIPTS[command];

if (!script) {
  process.stderr.write(
    `Unknown command "${command}". Commands: ${Object.keys(SCRIPTS).join(', ')}\n`,
  );
  process.exitCode = 1;
} else {
  runBundled(script, args).catch((error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.stack : String(error)}\n`,
    );
    process.exitCode = 1;
  });
}
