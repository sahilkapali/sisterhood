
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
  return window.localStorage.getItem(TOKEN_KEY) || "";
}

export function setAuthToken(token) {
  if (typeof window === "undefined") return;

  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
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
    ...options.headers,
  };

  if (token) {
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
    if (error.name === "AbortError") throw error;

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
      data.message ||
        `Request failed with status ${response.status}`
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

export { NORMALIZED_API_BASE as API_BASE };
