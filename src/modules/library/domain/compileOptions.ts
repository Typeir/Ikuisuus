/**
 * @fileoverview Shared compile option types for library MDX compilation flows.
 * @module modules/library/domain/compileOptions
 * @author Typeir
 * @version 1.0.0
 * @since 2026-06-01
 */

import type { EvaluateOptions } from 'next-mdx-remote-client/rsc';

/** Plugin options of the MDX evaluator. */
type EvaluateMdxOptions = EvaluateOptions['mdxOptions'];

/**
 * Options accepted by module compile utilities.
 *
 * @interface CompileOptions
 * @property {string} source - Raw MDX content to compile.
 * @property {Record<string, unknown>} [components] - Optional MDX component registry.
 * @property {EvaluateMdxOptions} [mdxOptions] - Optional MDX plugin options.
 * @property {string} [baseUrl] - Optional base URL for relative links.
 * @property {boolean} [parseFrontmatter=true] - Whether frontmatter should be parsed.
 * @property {{ keys: string[]; records: string[] }} [aspects] - Aspect index
 * @property {string} [locale] - Locale whose keyword index and shard prose to read.
 */
export interface CompileOptions {
  source: string;
  components?: Record<string, unknown>;
  mdxOptions?: EvaluateMdxOptions;
  baseUrl?: string;
  parseFrontmatter?: boolean;
  aspects?: { keys: string[]; records: string[] };
  locale?: string;
}

export type { EvaluateMdxOptions };

