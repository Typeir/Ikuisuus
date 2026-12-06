/**
 * @fileoverview Steps that prepare a clone, shared by `npm install` and `npm run setup`.
 *
 * @module scripts/bootstrap/repoSteps
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { runPawSync } from '../multirepo/pawSync';
import { installPrePush } from './installPrePush';
import { syncSkills } from './syncSkills';

/**
 * One step that is safe to repeat and does not throw.
 *
 * @interface RepoStep
 * @property {string} done - Text shown when the step succeeds.
 * @property {(repoRoot: string) => string | null} run - Runs the step and returns a warning or null.
 */
export interface RepoStep {
  done: string;
  run: (repoRoot: string) => string | null;
}

/** Every step, in the order it runs. */
export const REPO_STEPS: readonly RepoStep[] = [
  { done: 'PAW synced', run: (repoRoot) => runPawSync(repoRoot) },
  { done: 'Skills copied to .claude/skills', run: syncSkills },
  { done: 'pre-push hook installed', run: installPrePush },
];
