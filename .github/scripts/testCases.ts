/**
 * Test Cases
 *
 * @fileoverview Counts the cases in a test file and finds the markers that keep some of them from running.
 *
 * @module .github/scripts/testCases
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import ts from 'typescript';

/**
 * What a test file holds.
 *
 * @interface TestFileSummary
 * @property {number} cases - Cases, with one per row of a literal `each` table
 * @property {{ line: number; name: string }[]} markers - Markers in source order
 */
export interface TestFileSummary {
  cases: number;
  markers: { line: number; name: string }[];
}

/** Functions that declare a case. */
const CASE = new Set(['it', 'test', 'xit', 'xtest', 'fit']);

/** Functions that declare a group. */
const GROUP = new Set(['describe', 'suite', 'xdescribe', 'fdescribe']);

/** Functions that skip or single out by name alone. */
const NAMED_MARKER = /^(?:xit|xtest|xdescribe|fit|fdescribe|skip)$/;

/** Members and options that skip, single out or invert. */
const MARKER = new Set([
  'skip',
  'only',
  'todo',
  'skipIf',
  'runIf',
  'fails',
  'fixme',
]);

/** Members after which a call still declares a case or group. */
const MODIFIER = new Set([
  ...MARKER,
  'each',
  'for',
  'concurrent',
  'sequential',
  'shuffle',
  'describe',
  'parallel',
  'serial',
]);

/** Names commonly given to the test context, whose `skip()` ends a case. */
const CONTEXT = /^(?:ctx|context|t)$/;

/**
 * A callee such as `it.skip.each(table)`, taken apart.
 *
 * @interface Callee
 * @property {string} root - First name
 * @property {string[]} members - Names after it
 * @property {ts.Node | null} table - Argument of `each` or `for`
 */
interface Callee {
  root: string;
  members: string[];
  table: ts.Node | null;
}

/**
 * Takes a callee apart.
 *
 * @param {ts.Expression} expression - Callee of a call
 * @returns {Callee | null} Its parts, or null when it does not start with a name
 */
function readCallee(expression: ts.Expression): Callee | null {
  const members: string[] = [];
  let table: ts.Node | null = null;
  let at = expression;
  while (!ts.isIdentifier(at)) {
    if (ts.isPropertyAccessExpression(at)) {
      members.unshift(at.name.text);
      at = at.expression;
    } else if (ts.isCallExpression(at)) {
      table ??= at.arguments[0] ?? null;
      at = at.expression;
    } else if (ts.isTaggedTemplateExpression(at)) {
      table ??= at.template;
      at = at.tag;
    } else {
      return null;
    }
  }
  return { root: at.text, members, table };
}

/**
 * Counts the rows of an `each` table.
 *
 * @param {ts.Node | null} table - Argument of `each`
 * @param {ReadonlyMap<string, ts.ArrayLiteralExpression>} arrays - Array constants of the file
 * @returns {number} Rows, or 1 when they are not written in the file
 */
function countRows(
  table: ts.Node | null,
  arrays: ReadonlyMap<string, ts.ArrayLiteralExpression>,
): number {
  if (!table) return 1;
  if (ts.isAsExpression(table) || ts.isSatisfiesExpression(table)) {
    return countRows(table.expression, arrays);
  }
  if (ts.isIdentifier(table)) {
    return arrays.get(table.text)?.elements.length ?? 1;
  }
  if (ts.isArrayLiteralExpression(table)) return table.elements.length;
  if (ts.isTemplateExpression(table)) {
    const columns = table.head.text.trim().split('\n')[0].split('|').length;
    return Math.floor(table.templateSpans.length / columns);
  }
  return 1;
}

/**
 * Collects the constants of a file that hold an array literal.
 *
 * @param {ts.SourceFile} source - Parsed file
 * @returns {Map<string, ts.ArrayLiteralExpression>} Arrays by name
 */
function findArrays(
  source: ts.SourceFile,
): Map<string, ts.ArrayLiteralExpression> {
  const arrays = new Map<string, ts.ArrayLiteralExpression>();
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      let value = node.initializer;
      while (
        value &&
        (ts.isAsExpression(value) || ts.isSatisfiesExpression(value))
      ) {
        value = value.expression;
      }
      if (value && ts.isArrayLiteralExpression(value)) {
        arrays.set(node.name.text, value);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return arrays;
}

/**
 * Tells whether the arguments declare a case, unlike those of `test.skip(condition, reason)`.
 *
 * @param {ts.CallExpression} call - Call of a case function
 * @param {string[]} members - Names after the function
 * @returns {boolean} True when a body follows the title, or the case is a todo
 */
function declaresCase(call: ts.CallExpression, members: string[]): boolean {
  return (
    members.includes('todo') ||
    call.arguments
      .slice(1)
      .some((arg) => !ts.isStringLiteralLike(arg) && !ts.isNumericLiteral(arg))
  );
}

/**
 * Summarizes a test file.
 *
 * @param {string} content - File content
 * @returns {TestFileSummary} Case count and markers
 */
export function summarizeTests(content: string): TestFileSummary {
  const source = ts.createSourceFile(
    'file.tsx',
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const arrays = findArrays(source);
  const markers: TestFileSummary['markers'] = [];
  let cases = 0;

  const mark = (node: ts.Node, name: string): void => {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    markers.push({ line: line + 1, name });
  };

  const visit = (node: ts.Node, factor: number): void => {
    let inner = factor;
    if (ts.isPropertyAccessExpression(node) && MARKER.has(node.name.text)) {
      const root = readCallee(node)?.root ?? '';
      const ends = node.name.text === 'skip' && CONTEXT.test(root);
      if (CASE.has(root) || GROUP.has(root) || ends) {
        mark(node.name, `${root}.${node.name.text}`);
      }
    }
    if (ts.isCallExpression(node)) {
      const callee = readCallee(node.expression);
      const isOuter = !(
        ts.isCallExpression(node.parent) && node.parent.expression === node
      );
      if (ts.isIdentifier(node.expression) && callee) {
        if (NAMED_MARKER.test(callee.root)) mark(node, callee.root);
      }
      if (callee && isOuter && callee.members.every((m) => MODIFIER.has(m))) {
        const isGroup =
          GROUP.has(callee.root) || callee.members.includes('describe');
        const rows = callee.members.some((m) => m === 'each' || m === 'for')
          ? countRows(callee.table, arrays)
          : 1;
        if (isGroup) inner = factor * rows;
        else if (CASE.has(callee.root) && declaresCase(node, callee.members)) {
          cases += factor * rows;
        }
        if (isGroup || CASE.has(callee.root)) {
          node.arguments
            .filter(ts.isObjectLiteralExpression)
            .flatMap((options) => [...options.properties])
            .filter(ts.isPropertyAssignment)
            .filter(
              (option) =>
                MARKER.has(option.name.getText()) &&
                option.initializer.kind !== ts.SyntaxKind.FalseKeyword,
            )
            .forEach((option) =>
              mark(option, `${callee.root} { ${option.name.getText()} }`),
            );
        }
      }
    }
    ts.forEachChild(node, (child) => visit(child, inner));
  };

  visit(source, 1);
  return { cases, markers };
}
