/**
 * Corrections Auth Hook
 *
 * @fileoverview React hook for session-based authentication in the corrections module.
 *
 * @module modules/mdx-editor/application/hooks/useCorrectionsAuth
 * @version 1.0.0
 * @author Typeir
 * @since 2026-03-08
 */

'use client';

import {
    usePersistentUiDispatch,
    usePersistentUiState,
} from '@/lib/context/PersistentUiContext';
import { PERSISTED_UI_ACTION_TYPES } from '@/lib/types/persistentUiState';
import { isAdmin } from '@/lib/db/auth/schemas';
import { FetchError, fetcher } from '@/lib/fetch/fetcher';
import type { AuthUser } from '@/modules/mdx-editor/domain/types';
import { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * User as the auth API returns it.
 * @interface ServerUser
 * @property {string} username - Login name
 * @property {number} role - Integer role
 */
interface ServerUser {
  username: string;
  role: number;
}

/**
 * Maps the API's user to the editor's user.
 * @param {ServerUser} user - User from the auth API
 * @returns {AuthUser} User in the editor's vocabulary
 */
function toAuthUser(user: ServerUser): AuthUser {
  return {
    id: user.username,
    username: user.username,
    role: isAdmin(user.role) ? 'admin' : 'editor',
  };
}

/**
 * Body of `/api/auth/validate`.
 *
 * @interface ValidateResponse
 * @property {boolean} [valid] - Whether the token is still good
 * @property {object} [session] - Session the token belongs to
 */
interface ValidateResponse {
  valid?: boolean;
  session?: ServerUser;
}

/**
 * Body of `/api/auth/login`.
 *
 * @interface LoginResponse
 * @property {string} token - Bearer token to persist
 * @property {ServerUser} user - The signed-in user
 */
interface LoginResponse {
  token: string;
  user: ServerUser;
}

/**
 * Message for a failed login, preferring what the server said.
 *
 * @param {unknown} err - Thrown value
 * @returns {string} Message to show the user
 */
function loginErrorOf(err: unknown): string {
  if (err instanceof FetchError) {
    const body = err.body as { error?: string } | undefined;
    return body?.error ?? `HTTP ${err.status}`;
  }

  return err instanceof Error ? err.message : 'Login failed';
}


/**
 * State returned by useCorrectionsAuth.
 *
 * @property {string | null} token - Session token (null when logged out)
 * @property {AuthUser | null} user - Logged-in user info
 * @property {boolean} isHydrated - Whether persistent state has been hydrated
 * @property {boolean} isLoggingIn - Whether a login request is in flight
 * @property {string | null} error - Last auth error message
 */
export interface CorrectionsAuthState {
  /** Session token (null when logged out) */
  token: string | null;
  /** Logged-in user info */
  user: AuthUser | null;
  /** Whether persistent state has been hydrated */
  isHydrated: boolean;
  /** Whether a login request is in flight */
  isLoggingIn: boolean;
  /** Last auth error message */
  error: string | null;
}

/**
 * Actions returned by useCorrectionsAuth.
 *
 * @property {(username: string, password: string) => Promise<boolean>} login - Authenticate
 * @property {() => void} logout - Clear session
 * @property {() => void} clearError - Dismiss error message
 */
export interface CorrectionsAuthActions {
  /** Authenticate with username + password */
  login: (username: string, password: string) => Promise<boolean>;
  /** Clear session */
  logout: () => void;
  /** Dismiss error message */
  clearError: () => void;
}

/**
 * Hook that manages corrections module authentication.
 *
 * @returns {CorrectionsAuthState & CorrectionsAuthActions} Auth state and actions
 */
export function useCorrectionsAuth(): CorrectionsAuthState &
  CorrectionsAuthActions {
  const state = usePersistentUiState();
  const dispatch = usePersistentUiDispatch();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validated, setValidated] = useState(false);

  const storedToken = state.correctionsToken;
  const isHydrated = state.isHydrated;

  /** Persist session token to unified storage. */
  const persistToken = useCallback(
    (token: string | null) => {
      dispatch({
        type: PERSISTED_UI_ACTION_TYPES.SET_CORRECTIONS_TOKEN,
        payload: { token },
      });
    },
    [dispatch],
  );

  /** Validate stored token on hydration. */
  useEffect(() => {
    if (!isHydrated || validated || !storedToken) return;
    setValidated(true);

    fetcher<ValidateResponse>('/api/auth/validate', {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
      .then((data) => {
        if (data.valid && data.session) {
          setUser(toAuthUser(data.session));
          return;
        }

        /** Token is stale — clear it */
        persistToken(null);
        setUser(null);
      })
      .catch((err) => {
        /** A rejection is the server saying no; anything else is the network,
            where the token is kept so the user can retry. */
        if (!(err instanceof FetchError)) return;

        persistToken(null);
        setUser(null);
      });
  }, [isHydrated, storedToken, validated, persistToken]);

  /** Login action. */
  const login = useCallback(
    async (username: string, password: string): Promise<boolean> => {
      setIsLoggingIn(true);
      setError(null);
      try {
        const data = await fetcher<LoginResponse>('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });

        persistToken(data.token);
        setUser(toAuthUser(data.user));
        return true;
      } catch (err) {
        setError(loginErrorOf(err));
        return false;
      } finally {
        setIsLoggingIn(false);
      }
    },
    [persistToken],
  );

  /** Logout action. */
  const logout = useCallback(() => {
    if (storedToken) {
      fetcher('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${storedToken}` },
      }).catch(() => undefined);
    }
    persistToken(null);
    setUser(null);
    setError(null);
    setValidated(false);
  }, [persistToken, storedToken]);

  /** Clear error. */
  const clearError = useCallback(() => setError(null), []);

  return useMemo(
    () => ({
      token: storedToken,
      user,
      isHydrated,
      isLoggingIn,
      error,
      login,
      logout,
      clearError,
    }),
    [
      storedToken,
      user,
      isHydrated,
      isLoggingIn,
      error,
      login,
      logout,
      clearError,
    ],
  );
}
