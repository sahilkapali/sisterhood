const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

const defaultApiUrl = import.meta.env.DEV
  ? "http://localhost:5000/api"
  : "";

const API_BASE = (
  configuredApiUrl || defaultApiUrl
).replace(/\/+$/, "");

const NORMALIZED_API_BASE = API_BASE
  ? API_BASE.endsWith("/api")
    ? API_BASE
    : `${API_BASE}/api`
  : "";

const TOKEN_KEY = "sisterhood_jwt";

export function getAuthToken() {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.localStorage.getItem(TOKEN_KEY) ||
      window.sessionStorage.getItem(TOKEN_KEY) ||
      ""
    );
  } catch {
    return "";
  }
}

export function setAuthToken(token, { persist = true } = {}) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);

    if (token) {
      const targetStorage = persist
        ? window.localStorage
        : window.sessionStorage;
      targetStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage quota or privacy-mode write errors
  }
}

export function getOrCreateIdempotencyKey(scope = "checkout") {
  if (typeof window === "undefined") {
    return `${scope}-${Date.now()}`;
  }
  const key = `sisterhood_idem_${scope}`;
  try {
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${scope}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, generated);
    return generated;
  } catch {
    return `${scope}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function clearIdempotencyKey(scope = "checkout") {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(`sisterhood_idem_${scope}`);
  } catch {
    // Ignore storage errors
  }
}

export async function apiRequest(path, options = {}) {
  if (!NORMALIZED_API_BASE) {
    throw new Error(
      "Backend API URL is not configured. Set VITE_API_URL in the frontend environment variables."
    );
  }

  const { skipAuth = false, ...fetchOptions } = options;
  const token = skipAuth ? "" : getAuthToken();

  const isFormData =
    typeof FormData !== "undefined" &&
    fetchOptions.body instanceof FormData;

  const headers = {
    ...(fetchOptions.body !== undefined && !isFormData
      ? { "Content-Type": "application/json" }
      : {}),
    ...(fetchOptions.headers || {}),
  };

  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const normalizedPath = String(path || "").startsWith("/")
    ? path
    : `/${path}`;

  let response;

  try {
    response = await fetch(
      `${NORMALIZED_API_BASE}${normalizedPath}`,
      {
        ...fetchOptions,
        headers,
      }
    );
  } catch (error) {
    if (error?.name === "AbortError") throw error;

    throw new Error(
      "Unable to connect to the Sisterhood server. Please check your internet connection and backend deployment."
    );
  }

  const contentType =
    response.headers.get("content-type") || "";

  let data;

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({}));
  } else {
    const message = await response.text().catch(() => "");
    data = { message };
  }

  if (!response.ok) {
    const error = new Error(
      data?.message ||
        `Request failed with status ${response.status}`
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

export { NORMALIZED_API_BASE as API_BASE };