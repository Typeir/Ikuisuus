/**
 * @fileoverview Names the compile step writes onto MDX elements.
 * @description Kept apart from the plugin that writes them, so a component
 * reading the attribute does not pull the plugin into its bundle
 *
 * @module lib/constants/mdxElement
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-10
 */

/**
 * Attribute holding the authored name of an MDX component.
 *
 * @remarks The compiler writes the name into the element because a client
 * component carries none on the server.
 */
export const ELEMENT_NAME_ATTRIBUTE = 'data-element';
