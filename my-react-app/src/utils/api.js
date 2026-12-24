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
    return window.localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAuthToken(token) {
  if (typeof window === "undefined") return;

  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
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

  const token = getAuthToken();

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers = {
    ...(options.body !== undefined && !isFormData
      ? { "Content-Type": "application/json" }
      : {}),
    ...(options.headers || {}),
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
        ...options,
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