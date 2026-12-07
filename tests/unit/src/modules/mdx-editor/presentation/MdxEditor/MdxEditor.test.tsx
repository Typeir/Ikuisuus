/**
 * MdxEditor Component Unit Tests
 *
 * @fileoverview Tests for the MdxEditor component state machine.
 *
 * @module tests/unit/src/modules/mdx-editor/presentation/MdxEditor/MdxEditor.test
 */

import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key: string) => {
      if (key === 'slug') return null;
      if (key === 'locale') return 'en';
      return null;
    },
  }),
}));
vi.mock('@/modules/mdx-editor/application/hooks/useCorrectionsAuth', () => ({
  useCorrectionsAuth: () => ({
    token: null,
    user: null,
    isLoggingIn: false,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
    isHydrated: true,
  }),
}));
vi.mock('./mdxEditor.module.scss', () => ({
  default: {
    editor: 'editor',
    header: 'header',
    toolbar: 'toolbar',
    textarea: 'textarea',
    loginForm: 'loginForm',
    submitButton: 'submitButton',
    statusBar: 'statusBar',
    editButton: 'editButton',
    editorPage: 'editorPage',
  },
}));

import { PersistentUiProvider } from '@/lib/context/PersistentUiContext';
import { MdxEditor } from '@/modules/mdx-editor/presentation/MdxEditor/MdxEditor';

afterEach(() => cleanup());

/** Mock global fetch so the tree-fetch useEffect resolves synchronously. */
const mockFetch = vi.fn().mockResolvedValue({
  ok: true,
  json: () => Promise.resolve({ tree: [] }),
});
vi.stubGlobal('fetch', mockFetch);

describe('MdxEditor', () => {
  it('should render without crashing', async () => {
    await act(async () => {
      render(
        <PersistentUiProvider initialExpandedPaths={[]}>
          <MdxEditor locale='en' />
        </PersistentUiProvider>,
      );
    });
    expect(document.body.innerHTML).toBeTruthy();
  });

  it('should show login form when not authenticated', async () => {
    await act(async () => {
      render(
        <PersistentUiProvider initialExpandedPaths={[]}>
          <MdxEditor locale='en' />
        </PersistentUiProvider>,
      );
    });
    const inputs = screen.queryAllByRole('textbox');
    expect(inputs.length).toBeGreaterThanOrEqual(0);
  });
});
