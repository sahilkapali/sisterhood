import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "sisterhood_atelier_user_v1";
const ACCOUNTS_KEY = "sisterhood_atelier_accounts_v1";

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function useAuth() {
  const [user, setUser] = useState(() => readJson(STORAGE_KEY, null));

  useEffect(() => {
    try {
      if (user) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }, [user]);

  const register = useCallback(({ name, email, phone, password }) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanName = (name || "").trim();
    const cleanPhone = (phone || "").trim();
    const cleanPassword = password || "";

    if (!cleanName || !cleanEmail) {
      return { ok: false, error: "Please enter your name and email address." };
    }

    if (!cleanPassword) {
      return { ok: false, error: "Please create a password." };
    }

    const accounts = readJson(ACCOUNTS_KEY, []);
    const exists = accounts.some((acc) => acc.email === cleanEmail);
    if (exists) {
      return {
        ok: false,
        error: "An account with this email already exists. Please log in.",
      };
    }

    const newAccount = {
      id: `USR-${Date.now().toString(36).toUpperCase()}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password: cleanPassword,
    };

    try {
      window.localStorage.setItem(
        ACCOUNTS_KEY,
        JSON.stringify([...accounts, newAccount])
      );
    } catch {
      // Ignore storage quota or privacy mode errors
    }

    const sessionUser = {
      id: newAccount.id,
      name: newAccount.name,
      email: newAccount.email,
      phone: newAccount.phone,
    };

    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  }, []);

  const login = useCallback(({ email, password }) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = password || "";

    if (!cleanEmail || !cleanPassword) {
      return {
        ok: false,
        error: "Please enter both email and password.",
      };
    }

    const accounts = readJson(ACCOUNTS_KEY, []);
    const matched = accounts.find((acc) => acc.email === cleanEmail);

    if (!matched) {
      return {
        ok: false,
        error: "No account found for this email. Please register first.",
      };
    }

    if (matched.password !== undefined && matched.password !== cleanPassword) {
      return {
        ok: false,
        error: "Incorrect password for this account.",
      };
    }

    const sessionUser = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      phone: matched.phone || "",
    };

    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  return {
    user,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };
}