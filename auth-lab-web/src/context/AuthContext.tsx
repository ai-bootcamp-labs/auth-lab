import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "../lib/authApi";
import { clearToken, loadToken, saveToken, type StoredToken } from "../lib/tokenStorage";

type AuthState = {
  token: string | null;
  expiresAt: number | null;
  isAuthenticated: boolean;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<StoredToken | null>(() => loadToken());

  // Auto-logout when the stored token expires while the tab is open.
  useEffect(() => {
    if (!stored) return;
    const ms = stored.expiresAt - Date.now();
    if (ms <= 0) {
      clearToken();
      setStored(null);
      return;
    }
    const timer = window.setTimeout(() => {
      clearToken();
      setStored(null);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [stored]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    setStored(saveToken(data.token, data.expiresIn));
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    await authApi.register(email, password);
    // Auto-login after a successful registration so the new user lands in-app.
    const data = await authApi.login(email, password);
    setStored(saveToken(data.token, data.expiresIn));
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setStored(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: stored?.token ?? null,
      expiresAt: stored?.expiresAt ?? null,
      isAuthenticated: !!stored,
      login,
      register,
      logout,
    }),
    [stored, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider.");
  return ctx;
}
