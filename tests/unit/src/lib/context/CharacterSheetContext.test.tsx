/**
 * @fileoverview Tests that CharacterSheetProvider hydrates from storage, shares state through its hooks and persists changes.
 * @module tests/unit/src/lib/context/CharacterSheetContext.test
 */

import {
  CharacterSheetProvider,
  useActiveCharacter,
  useCharacters,
  useCharacterSheetDispatch,
  useCharacterSheetState,
} from '@/lib/context/CharacterSheetContext';
import {
  CHARACTER_SHEET_ACTION_TYPES,
  CHARACTER_SHEET_STORAGE_KEY,
} from '@/lib/types/characterSheet';
import {
  resetStorageSchemaCheck,
  STORAGE_SCHEMA_KEY,
  STORAGE_SCHEMA_VERSION,
} from '@/lib/utils/storageSchema';
import {
  fetchPersistentDataRef,
  removePersistentData,
  storePersistentData,
  storePersistentDataRef,
} from '@/lib/utils/storePersistentData';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Renders the shared sheet state as text and offers a button that activates a character.
 *
 * @component
 * @returns {JSX.Element} Readout of the provider state
 */
const Probe: React.FC = () => {
  const state = useCharacterSheetState();
  const dispatch = useCharacterSheetDispatch();
  const characters = useCharacters();
  const active = useActiveCharacter();

  return (
    <>
      <output data-testid='hydrated'>{String(state.isHydrated)}</output>
      <output data-testid='active-id'>{state.activeId ?? 'none'}</output>
      <output data-testid='count'>{characters.length}</output>
      <output data-testid='active-character'>{active?.id ?? 'none'}</output>
      <button
        type='button'
        onClick={() =>
          dispatch({
            type: CHARACTER_SHEET_ACTION_TYPES.SET_ACTIVE_ID,
            payload: { id: 'hero-1' },
          })
        }
      >
        Activate
      </button>
    </>
  );
};

/**
 * Renders the probe inside a CharacterSheetProvider.
 *
 * @returns {void}
 */
function renderProbe(): void {
  render(
    <CharacterSheetProvider>
      <Probe />
    </CharacterSheetProvider>,
  );
}

describe('CharacterSheetContext', () => {
  beforeEach(() => {
    resetStorageSchemaCheck();
    storePersistentData(STORAGE_SCHEMA_KEY, String(STORAGE_SCHEMA_VERSION));
  });

  afterEach(() => {
    removePersistentData(CHARACTER_SHEET_STORAGE_KEY);
    removePersistentData(STORAGE_SCHEMA_KEY);
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetStorageSchemaCheck();
  });

  it('should render provider without crashing', () => {
    render(
      <CharacterSheetProvider>
        <div>Test content</div>
      </CharacterSheetProvider>,
    );

    expect(screen.getByText('Test content')).toBeInTheDocument();
  });

  it('hydrates to an empty roster when nothing is stored', async () => {
    renderProbe();

    await waitFor(() =>
      expect(screen.getByTestId('hydrated')).toHaveTextContent('true'),
    );
    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('active-id')).toHaveTextContent('none');
    expect(screen.getByTestId('active-character')).toHaveTextContent('none');
  });

  it('restores the stored active id', async () => {
    storePersistentDataRef(
      CHARACTER_SHEET_STORAGE_KEY,
      JSON.stringify({ characters: [], activeId: 'stored-7' }),
    );

    renderProbe();

    await waitFor(() =>
      expect(screen.getByTestId('active-id')).toHaveTextContent('stored-7'),
    );
    expect(screen.getByTestId('active-character')).toHaveTextContent('none');
  });

  it('falls back to an empty roster when the stored payload is not JSON', async () => {
    storePersistentDataRef(CHARACTER_SHEET_STORAGE_KEY, '{not json');

    renderProbe();

    await waitFor(() =>
      expect(screen.getByTestId('hydrated')).toHaveTextContent('true'),
    );
    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('active-id')).toHaveTextContent('none');
  });

  it('ignores stored fields of the wrong type', async () => {
    storePersistentDataRef(
      CHARACTER_SHEET_STORAGE_KEY,
      JSON.stringify({ characters: 'nope', activeId: 42 }),
    );

    renderProbe();

    await waitFor(() =>
      expect(screen.getByTestId('hydrated')).toHaveTextContent('true'),
    );
    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('active-id')).toHaveTextContent('none');
  });

  it('shares a dispatched change with every consumer and persists it', async () => {
    const user = userEvent.setup();
    renderProbe();
    await waitFor(() =>
      expect(screen.getByTestId('hydrated')).toHaveTextContent('true'),
    );

    await user.click(screen.getByRole('button', { name: 'Activate' }));

    expect(screen.getByTestId('active-id')).toHaveTextContent('hero-1');
    await waitFor(() =>
      expect(fetchPersistentDataRef(CHARACTER_SHEET_STORAGE_KEY)).toBe(
        JSON.stringify({ characters: [], activeId: 'hero-1' }),
      ),
    );
    expect(window.localStorage.getItem(CHARACTER_SHEET_STORAGE_KEY)).toBe(
      JSON.stringify({ characters: [], activeId: 'hero-1' }),
    );
  });

  it.each([
    ['useCharacterSheetState', useCharacterSheetState],
    ['useCharacterSheetDispatch', useCharacterSheetDispatch],
  ])('%s throws outside the provider', (name, hook) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => renderHook(() => hook())).toThrow(
      `${name} must be used within a CharacterSheetProvider`,
    );
  });
});
