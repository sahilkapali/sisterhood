import { useState, useEffect, useCallback } from "react";
import { apiRequest, getAuthToken, setAuthToken } from "../utils/api";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [error, setError] = useState("");

  const refreshMe = useCallback(async () => {
    if (!getAuthToken()) {
      setUser(null);
      setError("");
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const data = await apiRequest("/auth/me");
      setUser(data.user || null);
      setError("");
      return data.user || null;
    } catch {
      setAuthToken("");
      setUser(null);
      setError("");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const register = useCallback(async ({ name, email, password, phone }) => {
    setError("");
    try {
      const payload = { name, email, password };
      if (phone?.trim()) {
        payload.phone = phone.trim();
      }
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      const msg = err?.message || "Registration failed";
      setError(msg);
      throw err;
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setError("");
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      const msg = err?.message || "Login failed";
      setError(msg);
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken("");
    setUser(null);
    setError("");
  }, []);

  return {
    user,
    loading,
    error,
    setError,
    login,
    register,
    logout,
    refreshMe,
  };
}