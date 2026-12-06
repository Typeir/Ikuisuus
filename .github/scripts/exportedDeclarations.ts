/**
 * Exported Declarations
 *
 * @fileoverview Finds the exported declarations of a file that have no JSDoc block of their own.
 *
 * @module .github/scripts/exported-declarations
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import ts from 'typescript';

/**
 * One exported declaration without JSDoc.
 *
 * @interface UndocumentedExport
 * @property {number} line - Line number, from 1
 * @property {string} name - Declared name, or `default`
 */
export interface UndocumentedExport {
  line: number;
  name: string;
}

/**
 * Tells whether a statement has a JSDoc block that is not the file heading.
 *
 * @param {ts.Node} node - Statement to test
 * @returns {boolean} True when at least one block has text
 */
function hasJsdoc(node: ts.Node): boolean {
  return ts.getJSDocCommentsAndTags(node).some((entry) => {
    const text = entry.getText();
    return !text.includes('@fileoverview') && /[^\s/*]/.test(text);
  });
}

/**
 * Lists the names a statement declares.
 *
 * @param {ts.Statement} statement - Top-level statement
 * @returns {string[]} Declared names, `default` for an unnamed one, empty for other statements
 */
function declaredNames(statement: ts.Statement): string[] {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map(({ name }) =>
      name.getText(),
    );
  }
  if (
    ts.isFunctionDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement) ||
    ts.isModuleDeclaration(statement)
  ) {
    return [statement.name?.getText() ?? 'default'];
  }
  return [];
}

/**
 * Lists the local names a file exports by reference.
 *
 * @param {ts.SourceFile} source - Parsed file
 * @returns {Set<string>} Names in `export { a }` and `export default a`
 */
function referencedExports(source: ts.SourceFile): Set<string> {
  return new Set(
    source.statements.flatMap((statement) => {
      if (ts.isExportAssignment(statement)) {
        return ts.isIdentifier(statement.expression)
          ? [statement.expression.text]
          : [];
      }
      const clause =
        ts.isExportDeclaration(statement) && !statement.moduleSpecifier
          ? statement.exportClause
          : undefined;
      return clause && ts.isNamedExports(clause)
        ? clause.elements.map((item) => (item.propertyName ?? item.name).text)
        : [];
    }),
  );
}

/**
 * Finds the exported declarations without JSDoc, one per name.
 *
 * @param {ts.SourceFile} source - Parsed file with parent links
 * @returns {UndocumentedExport[]} Declarations in source order
 */
export function findUndocumentedExports(
  source: ts.SourceFile,
): UndocumentedExport[] {
  const referenced = referencedExports(source);
  const documented = new Set<string>();
  const found = new Map<string, UndocumentedExport>();

  for (const statement of source.statements) {
    const isAssignment =
      ts.isExportAssignment(statement) &&
      !ts.isIdentifier(statement.expression);
    const names = isAssignment ? ['default'] : declaredNames(statement);
    const isExported =
      isAssignment ||
      (ts.canHaveModifiers(statement) &&
        ts
          .getModifiers(statement)
          ?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) === true);
    const exported = names.filter((name) => isExported || referenced.has(name));

    if (hasJsdoc(statement)) {
      exported.forEach((name) => documented.add(name));
      continue;
    }
    const { line } = source.getLineAndCharacterOfPosition(statement.getStart());
    for (const name of exported) {
      if (!found.has(name)) found.set(name, { line: line + 1, name });
    }
  }

  return [...found.values()].filter(({ name }) => !documented.has(name));
}
