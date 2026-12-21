/**
 * @fileoverview Unit tests for the responsive layout shell.
 * @description Covers the labs route check, the mirrored labs aside and the potion switch that picks which aside the mobile menu shows.
 *
 * @module tests/unit/src/app/[locale]/utils/responsiveLayoutShell.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @requires vitest
 * @requires @/app/[locale]/utils/responsiveLayoutShell
 */

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ui = vi.hoisted(() => ({ pathname: '/en/labs', open: true }));

vi.mock('next/navigation', () => ({
  usePathname: () => ui.pathname,
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/lib/context/PersistentUiContext', () => ({
  useSidebarMenuState: () => ({ isOpen: ui.open }),
  useSidebarMenuActions: () => ({ toggle: vi.fn(), close: vi.fn() }),
}));

vi.mock('@/lib/embed', () => ({
  EmbedLinkBridge: () => null,
  isEmbedPathname: () => false,
}));

vi.mock('@/lib/components/flashlight/FlashlightLayer', () => ({
  default: () => null,
}));

vi.mock('@/lib/components/preferences/PreferencesModal', () => ({
  PreferencesModal: () => null,
}));

vi.mock('@/lib/components/themeToggle/ThemeToggleButton', () => ({
  ThemeToggleButton: () => null,
}));

vi.mock('@/lib/components/ui', () => ({
  NotificationProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

vi.mock(
  '@/modules/character-builder/presentation/SelectedCharacter/selectedCharacterBadge',
  () => ({ SelectedCharacterBadge: () => null }),
);

vi.mock('@/modules/navigation-sidebar', () => ({
  SidebarShell: () => <nav data-testid='navigation-tree' />,
}));

vi.mock('@/modules/search/presentation/SearchBar/SearchBar', () => ({
  SearchBar: () => null,
}));

vi.mock('@/modules/tools-menu', () => ({
  ToolsMenu: () => null,
  useToolRegistry: () => [],
}));

vi.mock('@/app/[locale]/utils/mobileTitleBar', () => ({
  MobileTitleBar: () => null,
}));

vi.mock('@/app/[locale]/utils/useThemeChangedEvent', () => ({
  useThemeChangedEvent: () => undefined,
}));

import ResponsiveLayoutShell, {
  isLabsPathname,
} from '@/app/[locale]/utils/responsiveLayoutShell';
import styles from '@/app/[locale]/utils/responsiveLayoutShell.module.scss';

const renderShell = () =>
  render(
    <ResponsiveLayoutShell tree={[]}>
      <p>page</p>
    </ResponsiveLayoutShell>,
  );

const navigationAside = () =>
  screen.getByTestId('navigation-tree').closest('aside') as HTMLElement;

describe('isLabsPathname', () => {
  it.each(['/en/labs', '/en/labs/', '/fi/labs/sheets/monster'])(
    'accepts %s',
    (pathname) => {
      expect(isLabsPathname(pathname)).toBe(true);
    },
  );

  it.each(['/en', '/en/library/labs', '/en/labsheet', '/labs'])(
    'rejects %s',
    (pathname) => {
      expect(isLabsPathname(pathname)).toBe(false);
    },
  );
});

describe('ResponsiveLayoutShell', () => {
  beforeEach(() => {
    ui.pathname = '/en/labs';
    ui.open = true;
  });

  it('renders no labs aside or switch outside labs routes', () => {
    ui.pathname = '/en/library/rules';
    renderShell();

    expect(screen.queryByTestId('labs-sidebar')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'labsSidebar.showLabs' }),
    ).not.toBeInTheDocument();
  });

  it('renders an empty labs aside on labs routes', () => {
    renderShell();

    const aside = screen.getByTestId('labs-sidebar');
    expect(aside).toHaveAttribute('aria-label', 'labsSidebar.label');
    expect(aside).toHaveClass(styles.mobileMenu, styles.mirrored);
    expect(aside.textContent).toBe('');
  });

  it('shows the navigation first in the open mobile menu', () => {
    renderShell();

    expect(navigationAside()).toHaveClass(styles.isOpen);
    expect(screen.getByTestId('labs-sidebar')).not.toHaveClass(styles.isOpen);
  });

  it('swaps the open menu between navigation and labs with the potion', () => {
    renderShell();

    fireEvent.click(
      screen.getByRole('button', { name: 'labsSidebar.showLabs' }),
    );
    expect(screen.getByTestId('labs-sidebar')).toHaveClass(styles.isOpen);
    expect(navigationAside()).not.toHaveClass(styles.isOpen);

    const back = screen.getByRole('button', {
      name: 'labsSidebar.showNavigation',
    });
    expect(back).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(back);
    expect(navigationAside()).toHaveClass(styles.isOpen);
    expect(screen.getByTestId('labs-sidebar')).not.toHaveClass(styles.isOpen);
  });

  it('hides the potion while the menu is closed', () => {
    ui.open = false;
    const { container } = renderShell();

    const potion = container.querySelector(
      'button[aria-label="labsSidebar.showLabs"]',
    );
    expect(
      screen.queryByRole('button', { name: 'labsSidebar.showLabs' }),
    ).not.toBeInTheDocument();
    expect(potion).toHaveAttribute('aria-hidden', 'true');
    expect(potion).toHaveAttribute('tabindex', '-1');
    expect(potion).not.toHaveClass(styles.isOpen);
  });
});
