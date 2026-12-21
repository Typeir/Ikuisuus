/**
 * @fileoverview Unit tests for ClientProviders wrapper component
 * @description Tests for client-only provider composition in layout
 *
 * @module tests/unit/src/app/[locale]/ClientProviders.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @requires vitest - Test framework
 * @requires @testing-library/react - React testing utilities
 * @requires @/app/[locale]/ClientProviders - Component under test
 */

import ClientProviders from '@/app/[locale]/ClientProviders';
import { ArkheLink } from '@/lib/components/arkhe/ArkheLink';
import { ARKHE_ICONS } from '@/lib/components/arkhe/arkheIcons';
import { useArkhe } from '@arkhe/react';
import { render, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { describe, expect, it, vi } from 'vitest';

/**
 * Writes what the nearest Arkhé provider supplies onto data attributes.
 *
 * @returns {JSX.Element} Probe element.
 */
const ArkheProbe = (): JSX.Element => {
  const arkhe = useArkhe();
  return (
    <span
      data-testid='arkhe-probe'
      data-locale={arkhe.locale}
      data-close={arkhe.labels.close}
      data-link={String(arkhe.link === ArkheLink)}
      data-arrow={String(arkhe.icons.some((set) => set.arrow === ARKHE_ICONS.arrow))}
    />
  );
};

// Mock ResponsiveLayoutShell
vi.mock('@/app/[locale]/utils/responsiveLayoutShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='responsive-layout-shell'>{children}</div>
  ),
}));

describe('ClientProviders', () => {
  const mockTree = [
    { path: '/test/path1', name: 'item1' },
    { path: '/test/path2', name: 'item2' },
  ];

  const mockMessages = {
    common: { test: 'Test' },
    layout: { title: 'Title' },
  };

  const mockExpandedPaths = ['monsters', 'monsters/dragons'];

  it('should render without crashing', () => {
    expect(() => {
      render(
        <ClientProviders
          locale='en'
          tree={mockTree}
          messages={mockMessages}
          initialExpandedPaths={mockExpandedPaths}>
          <div>Test Content</div>
        </ClientProviders>
      );
    }).not.toThrow();
  });

  it('should render children', () => {
    render(
      <ClientProviders
        locale='en'
        tree={mockTree}
        messages={mockMessages}
        initialExpandedPaths={mockExpandedPaths}>
        <div>Test Child Content</div>
      </ClientProviders>
    );

    expect(screen.getByText('Test Child Content')).toBeInTheDocument();
  });

  it('should wrap children in ResponsiveLayoutShell', () => {
    render(
      <ClientProviders
        locale='en'
        tree={mockTree}
        messages={mockMessages}
        initialExpandedPaths={mockExpandedPaths}>
        <div>Content</div>
      </ClientProviders>
    );

    expect(screen.getByTestId('responsive-layout-shell')).toBeInTheDocument();
  });

  it('should accept locale prop', () => {
    const { rerender } = render(
      <ClientProviders
        locale='en'
        tree={mockTree}
        messages={mockMessages}
        initialExpandedPaths={mockExpandedPaths}>
        <div>Content</div>
      </ClientProviders>
    );

    expect(() => {
      rerender(
        <ClientProviders
          locale='es'
          tree={mockTree}
          messages={mockMessages}
          initialExpandedPaths={mockExpandedPaths}>
          <div>Content</div>
        </ClientProviders>
      );
    }).not.toThrow();
  });

  it('should accept tree prop', () => {
    const alternateTree = [{ path: '/other/path', name: 'other' }];

    expect(() => {
      render(
        <ClientProviders
          locale='en'
          tree={alternateTree}
          messages={mockMessages}
          initialExpandedPaths={mockExpandedPaths}>
          <div>Content</div>
        </ClientProviders>
      );
    }).not.toThrow();
  });

  it('should handle empty tree', () => {
    expect(() => {
      render(
        <ClientProviders
          locale='en'
          tree={[]}
          messages={mockMessages}
          initialExpandedPaths={mockExpandedPaths}>
          <div>Content</div>
        </ClientProviders>
      );
    }).not.toThrow();
  });

  it('should handle multiple children', () => {
    render(
      <ClientProviders
        locale='en'
        tree={mockTree}
        messages={mockMessages}
        initialExpandedPaths={mockExpandedPaths}>
        <div>Child 1</div>
        <div>Child 2</div>
      </ClientProviders>
    );

    expect(screen.getByText('Child 1')).toBeInTheDocument();
    expect(screen.getByText('Child 2')).toBeInTheDocument();
  });

  it('supplies the Arkhé adapters from the locale and the arkhe namespace', () => {
    render(
      <ClientProviders
        locale='fi'
        tree={mockTree}
        messages={{ ...mockMessages, arkhe: { close: 'Sulje' } }}
        initialExpandedPaths={[]}>
        <ArkheProbe />
      </ClientProviders>
    );

    const probe = screen.getByTestId('arkhe-probe');
    expect(probe).toHaveAttribute('data-locale', 'fi');
    expect(probe).toHaveAttribute('data-close', 'Sulje');
    expect(probe).toHaveAttribute('data-link', 'true');
    expect(probe).toHaveAttribute('data-arrow', 'true');
  });

  it('keeps Arkhé English labels when the locale has no arkhe namespace', () => {
    render(
      <ClientProviders
        locale='en'
        tree={mockTree}
        messages={mockMessages}
        initialExpandedPaths={[]}>
        <ArkheProbe />
      </ClientProviders>
    );

    expect(screen.getByTestId('arkhe-probe')).toHaveAttribute(
      'data-close',
      'Close'
    );
  });

  it('should handle empty initialExpandedPaths', () => {
    expect(() => {
      render(
        <ClientProviders
          locale='en'
          tree={mockTree}
          messages={mockMessages}
          initialExpandedPaths={[]}>
          <div>Content</div>
        </ClientProviders>
      );
    }).not.toThrow();
  });
});
