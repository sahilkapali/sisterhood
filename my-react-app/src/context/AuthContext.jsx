import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiRequest, getAuthToken, setAuthToken } from "../utils/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await apiRequest("/auth/me");
      if (data?.user) {
        setUser(data.user);
        return data.user;
      }
      setAuthToken("");
      setUser(null);
      return null;
    } catch (err) {
      // Clear token only on explicit auth failures (401/403)
      if (err?.status === 401 || err?.status === 403) {
        setAuthToken("");
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email, password, { rememberMe = true } = {}) => {
      setAuthError("");
      try {
        const data = await apiRequest("/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email: String(email || "").trim().toLowerCase(),
            password: String(password || ""),
          }),
        });

        if (!data?.token || !data?.user) {
          throw new Error("Invalid login response from server.");
        }

        setAuthToken(data.token, { persist: Boolean(rememberMe) });
        setUser(data.user);
        return data.user;
      } catch (err) {
        const message = err?.message || "Login failed.";
        setAuthError(message);
        throw err;
      }
    },
    []
  );

  const register = useCallback(
    async ({ name, email, password, phone = "", rememberMe = true }) => {
      setAuthError("");
      try {
        const data = await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: String(name || "").trim(),
            email: String(email || "").trim().toLowerCase(),
            password: String(password || ""),
            phone: String(phone || "").trim(),
          }),
        });

        if (!data?.token || !data?.user) {
          throw new Error("Invalid registration response from server.");
        }

        setAuthToken(data.token, { persist: Boolean(rememberMe) });
        setUser(data.user);
        return data.user;
      } catch (err) {
        const message = err?.message || "Registration failed.";
        setAuthError(message);
        throw err;
      }
    },
    []
  );

  const logout = useCallback(() => {
    setAuthToken("");
    setUser(null);
    setAuthError("");
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === "admin",
      login,
      register,
      logout,
      refreshUser,
      clearAuthError: () => setAuthError(""),
    }),
    [user, loading, authError, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}