import { useState, useEffect, useCallback, useRef } from "react";
import { apiRequest, getAuthToken, setAuthToken } from "../utils/api";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [error, setError] = useState("");
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshMe = useCallback(async () => {
    if (!getAuthToken()) {
      if (mountedRef.current) {
        setUser(null);
        setError("");
        setLoading(false);
      }
      return null;
    }

    if (mountedRef.current) {
      setLoading(true);
    }

    try {
      const data = await apiRequest("/auth/me");
      const nextUser = data?.user ?? null;
      if (mountedRef.current) {
        setUser(nextUser);
        setError("");
      }
      return nextUser;
    } catch {
      setAuthToken("");
      if (mountedRef.current) {
        setUser(null);
        setError("");
      }
      return null;
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const register = useCallback(async ({ name, email, password, phone }) => {
    if (mountedRef.current) {
      setError("");
    }
    try {
      const payload = {
        name: String(name || "").trim(),
        email: String(email || "").trim().toLowerCase(),
        password,
      };
      if (typeof phone === "string" && phone.trim()) {
        payload.phone = phone.trim();
      }
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (data?.token) {
        setAuthToken(data.token);
      }
      const nextUser = data?.user ?? null;
      if (mountedRef.current) {
        setUser(nextUser);
      }
      return nextUser;
    } catch (err) {
      const msg = err?.message || "Registration failed";
      if (mountedRef.current) {
        setError(msg);
      }
      throw err;
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    if (mountedRef.current) {
      setError("");
    }
    try {
      const payload = {
        email: String(email || "").trim().toLowerCase(),
        password,
      };
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (data?.token) {
        setAuthToken(data.token);
      }
      const nextUser = data?.user ?? null;
      if (mountedRef.current) {
        setUser(nextUser);
      }
      return nextUser;
    } catch (err) {
      const msg = err?.message || "Login failed";
      if (mountedRef.current) {
        setError(msg);
      }
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken("");
    if (mountedRef.current) {
      setUser(null);
      setError("");
    }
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