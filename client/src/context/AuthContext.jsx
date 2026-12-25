import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMe, loginRequest, registerRequest } from '../api/auth.js';
import { clearToken, getToken, setToken } from '../utils/storage.js';

const AuthContext = createContext(null);

/**
 * Keeps track of who is logged in. The token lives in localStorage so the user
 * stays logged in after a refresh; on start the app asks the server who the
 * token belongs to.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "loading" only while we are checking an existing token.
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'ready'));

  useEffect(() => {
    if (!getToken()) return undefined;

    const controller = new AbortController();
    fetchMe(controller.signal)
      .then(({ user: me }) => setUser(me))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        // An invalid or expired token is removed; a network error keeps it for next time.
        if (error.status === 401) clearToken();
      })
      .finally(() => {
        if (!controller.signal.aborted) setStatus('ready');
      });

    return () => controller.abort();
  }, []);

  const completeLogin = useCallback(({ user: nextUser, token }) => {
    setToken(token);
    setUser(nextUser);
    return nextUser;
  }, []);

  const login = useCallback(async (values) => completeLogin(await loginRequest(values)), [completeLogin]);
  const register = useCallback(
    async (values) => completeLogin(await registerRequest(values)),
    [completeLogin],
  );
  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, status, login, register, logout }),
    [user, status, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
