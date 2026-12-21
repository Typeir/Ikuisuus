/**
 * @fileoverview Flex Renderer Component
 * @description Renders children in a horizontal flex row.
 *
 * @module modules/library/presentation/components/FlexRenderer/FlexRenderer
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-17
 */

import React from 'react';

type FlexRendererProps = {
  /** Any React nodes to be laid out horizontally */
  children: React.ReactNode;
};

/**
 * Renders children in a horizontal flex row.
 *
 * @param {FlexRendererProps} props - Component props.
 * @param {React.ReactNode} props.children - React nodes to render inside the flex container.
 * @returns {JSX.Element} JSX element rendering children in a horizontal flexbox.
 */
const FlexRenderer: React.FC<FlexRendererProps> = ({ children }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        gap: '5rem',
        padding: '0.5rem 0',
        overflowX: 'hidden',
      }}>
      {children}
    </div>
  );
};

export default FlexRenderer;
