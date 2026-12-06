/**
 * @fileoverview Rejects a library link that reaches no page.
 * @module application/rules/linkDead
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { LinkToken } from '../../domain/document.ts';
import type { Rule, RuleContext } from '../../domain/rule.ts';
import { SUPPORTED_LOCALES } from '../../grammar/locales.ts';
import { finding, libraryTarget, replaceWith, resolvePage } from './support.ts';

/** Matches a link that names a locale and then skips the library segment. */
const LOCALE_ONLY = /^\/([a-z]{2})(\/(?!library(?:\/|$))[^?#]+)/i;

/**
 * Checks one link against the route table.
 *
 * @param {LinkToken} link - Link to check
 * @param {RuleContext} context - File, registry and settings
 * @returns {Diagnostic | null} Finding, null when the link is fine or leaves the library
 */
function checkLink(link: LinkToken, { document, registry }: RuleContext): Diagnostic | null {
  const stray = LOCALE_ONLY.exec(link.url);
  if (stray && (SUPPORTED_LOCALES as readonly string[]).includes((stray[1] ?? '').toLowerCase())) {
    const shorthand = link.url.slice((stray[1] ?? '').length + 1);
    const target = libraryTarget(shorthand, document.locale);
    const reachable = target !== null && resolvePage(registry, target) !== undefined;
    return finding(
      linkDead,
      link.urlSpan,
      `Link "${link.url}" names a locale but not the library, so it is never expanded.`,
      reachable ? replaceWith('Drop the locale prefix', link.urlSpan, shorthand) : undefined,
    );
  }
  const target = libraryTarget(link.url, document.locale);
  if (target === null || target.route === '/' || resolvePage(registry, target)) return null;
  return finding(linkDead, link.urlSpan, `Library link "${link.url}" resolves to no page.`);
}

/** Rule rejecting library links with no page behind them. */
export const linkDead: Rule = {
  id: 'link/dead',
  severity: 'error',
  summary: 'A library link resolves to no content file.',
  check: (context) => context.document.links.map((link) => checkLink(link, context)).filter((diagnostic): diagnostic is Diagnostic => diagnostic !== null),
};
