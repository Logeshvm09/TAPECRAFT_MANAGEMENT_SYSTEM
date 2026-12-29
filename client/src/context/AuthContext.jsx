import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearStoredToken,
  fetchCurrentAdmin,
  getStoredToken,
  loginAdmin,
  setStoredToken,
  setupInitialAdmin,
  subscribeUnauthorized
} from '../services/api';

const AuthContext = createContext({
  admin: null,
  loading: true,
  isAuthenticated: false,
  sessionNotice: '',
  clearSessionNotice: () => {},
  login: async () => {},
  setupAdmin: async () => {},
  logout: () => {}
});

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await fetchCurrentAdmin();
        if (active) {
          setAdmin(res.admin);
        }
      } catch {
        clearStoredToken();
        if (active) {
          setAdmin(null);
          setSessionNotice('Your session expired or is no longer valid. Please sign in again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();

    const unsubscribe = subscribeUnauthorized(() => {
      clearStoredToken();
      setAdmin(null);
      setSessionNotice('Your admin session expired. Please sign in again.');
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await loginAdmin(credentials);
    setStoredToken(res.token);
    setAdmin(res.admin);
    setSessionNotice('');
    return res.admin;
  }, []);

  const setupAdmin = useCallback(async (payload) => {
    const res = await setupInitialAdmin(payload);
    setStoredToken(res.token);
    setAdmin(res.admin);
    setSessionNotice('');
    return res.admin;
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setAdmin(null);
    setSessionNotice('');
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        isAuthenticated: Boolean(admin),
        sessionNotice,
        clearSessionNotice,
        login,
        setupAdmin,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
