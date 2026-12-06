/**
 * Color Literals
 *
 * @fileoverview Finds colors written as values instead of theme tokens, in stylesheets and in TSX.
 *
 * @module .github/scripts/colorLiterals
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import ts from 'typescript';

/**
 * One color literal.
 *
 * @interface ColorLiteral
 * @property {number} line - Line number, from 1
 * @property {string} text - The literal as written
 */
export interface ColorLiteral {
  line: number;
  text: string;
}

/** Every CSS named color, plus `transparent`. */
const NAMES =
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood
  cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray
  darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue
  firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
  hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
  lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue
  mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred
  midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple
  rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
  slategray slategrey snow springgreen steelblue tan teal thistle tomato transparent turquoise violet wheat white
  whitesmoke yellow yellowgreen`.split(/\s+/);

/** A hex color of 3, 4, 6 or 8 digits. */
const HEX = /(?<![\w&-])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\w-])/gi;

/** A color function and everything up to its first closing or nested parenthesis. */
const COLOR_FUNCTION =
  /(?<![\w$-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(([^()]*)([()])/gi;

/** A named color as a whole word, not part of a longer name. */
const NAMED = new RegExp(`(?<![\\w$.@#%-])(?:${NAMES.join('|')})(?![\\w(-])`, 'gi');

/** Declarations whose values hold names chosen by the author, not colors. */
const NAME_PROPERTY =
  /^(?:animation(?:-name)?|font(?:-family)?|grid-.*|counter-.*|container(?:-name)?|will-change|transition-property|view-transition-name)$/i;

/** Object keys and JSX attributes that take a color in TSX. */
const COLOR_KEY = /(?:^|[a-z-])(?:color|fill|stroke|background|shadow|outline|border)$|^(?:background|border|outline|textDecoration|caret|accent)/i;

/**
 * Replaces text with spaces and keeps its line breaks, so offsets still hold.
 *
 * @param {string} text - Text to hide
 * @returns {string} Same length, blank
 */
function blank(text: string): string {
  return text.replace(/[^\n]/g, ' ');
}

/**
 * Finds the hex and function literals in one value.
 *
 * @param {string} value - CSS value
 * @returns {{ index: number; text: string }[]} Literals with their offsets
 */
function findWrittenColors(value: string): { index: number; text: string }[] {
  const functions = [...value.matchAll(COLOR_FUNCTION)].filter(
    ([, channels, end]) =>
      end === ')'
        ? /\d/.test(channels) && !/[$]/.test(channels)
        : /\d[^/]*\/[^/]*$/.test(channels),
  );
  return [...value.matchAll(HEX), ...functions].map((match) => ({
    index: match.index,
    text: match[0],
  }));
}

/**
 * Finds the named colors in one value.
 *
 * @param {string} value - CSS value
 * @returns {{ index: number; text: string }[]} Names with their offsets
 */
function findNamedColors(value: string): { index: number; text: string }[] {
  return [...value.matchAll(NAMED)].map((match) => ({
    index: match.index,
    text: match[0],
  }));
}

/**
 * One statement of a stylesheet, without comments, strings and interpolations.
 *
 * @interface Statement
 * @property {number} offset - Offset in the file
 * @property {string} text - The statement, up to its `;`, `{` or `}`
 * @property {boolean} opensBlock - True when a block follows
 */
interface Statement {
  offset: number;
  text: string;
  opensBlock: boolean;
}

/**
 * Splits a CSS or SCSS file into statements.
 *
 * @param {string} content - File content
 * @returns {Statement[]} Statements in source order
 */
function splitStatements(content: string): Statement[] {
  const code = content
    .replace(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'|url\([^)]*\)|(?<!:)\/\/[^\n]*/g, blank)
    .replace(/#\{[^{}]*\}/g, (text) => `$${blank(text).slice(1)}`);
  let offset = 0;
  return [...code.matchAll(/[;{}]|$/g)].map((stop) => {
    const text = code.slice(offset, stop.index);
    const statement = { offset, text, opensBlock: stop[0] === '{' };
    offset = stop.index + 1;
    return statement;
  });
}

/**
 * Finds everything in a palette file that is not a custom property or a block around one.
 *
 * @param {string} content - File content
 * @returns {ColorLiteral[]} First line of each such statement
 */
export function findPaletteStrays(content: string): ColorLiteral[] {
  return splitStatements(content)
    .filter(({ text, opensBlock }) =>
      opensBlock
        ? /^\s*@(?!media\b|supports\b|layer\b)/.test(text)
        : text.trim() !== '' && !/^\s*--[\w-]+\s*:/.test(text),
    )
    .map(({ offset, text }) => {
      const index = offset + text.length - text.trimStart().length;
      return {
        line: content.slice(0, index).split('\n').length,
        text: content.slice(index).split('\n')[0].trim(),
      };
    });
}

/**
 * Finds every color literal in the values of a CSS or SCSS file.
 *
 * @param {string} content - File content
 * @returns {ColorLiteral[]} Literals in source order
 */
export function findInStylesheet(content: string): ColorLiteral[] {
  const found: { index: number; text: string }[] = [];

  for (const { offset, text: statement, opensBlock } of splitStatements(content)) {
    const property = /^\s*(--[\w-]+|[$\w-]+)\s*:/.exec(statement);
    const isAtRule = /^\s*@(?:include|return|if|else|each)\b/.test(statement);
    if (!isAtRule && (opensBlock || !property)) continue;
    const from = property && !isAtRule ? property[0].length : 0;
    const value = statement.slice(from);
    const literals = [
      ...findWrittenColors(value),
      ...(property && NAME_PROPERTY.test(property[1])
        ? []
        : findNamedColors(value)),
    ];
    found.push(
      ...literals.map(({ index, text }) => ({
        index: offset + from + index,
        text,
      })),
    );
  }

  return found
    .sort((a, b) => a.index - b.index)
    .map(({ index, text }) => ({
      line: content.slice(0, index).split('\n').length,
      text,
    }));
}

/**
 * Tells whether a string sits where a color is expected.
 *
 * @param {ts.Node} node - String literal
 * @returns {boolean} True for the value of a color property, attribute or `var()` fallback
 */
function isColorPosition(node: ts.Node): boolean {
  for (let at = node.parent; at; at = at.parent) {
    if (ts.isPropertyAssignment(at) || ts.isJsxAttribute(at)) {
      return COLOR_KEY.test(at.name.getText().replace(/['"]/g, ''));
    }
    if (
      !ts.isConditionalExpression(at) &&
      !ts.isBinaryExpression(at) &&
      !ts.isParenthesizedExpression(at) &&
      !ts.isJsxExpression(at) &&
      !ts.isTemplateExpression(at) &&
      !ts.isTemplateSpan(at) &&
      !ts.isAsExpression(at)
    ) {
      return false;
    }
  }
  return false;
}

/**
 * Finds every color literal in the strings of a TSX file.
 *
 * @param {string} content - File content
 * @returns {ColorLiteral[]} Literals in source order
 */
export function findInTsx(content: string): ColorLiteral[] {
  const source = ts.createSourceFile(
    'file.tsx',
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const found: ColorLiteral[] = [];

  const visit = (node: ts.Node): void => {
    const isText =
      ts.isStringLiteralLike(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node);
    if (isText && !ts.isImportDeclaration(node.parent)) {
      const raw = node.getText();
      const literals = [
        ...findWrittenColors(raw),
        ...(isColorPosition(node) ? findNamedColors(raw) : []),
      ];
      for (const { index, text } of literals) {
        const at = source.getLineAndCharacterOfPosition(node.getStart() + index);
        found.push({ line: at.line + 1, text });
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(source);
  return found;
}
