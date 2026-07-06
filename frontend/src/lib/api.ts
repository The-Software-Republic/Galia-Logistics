import axios, { AxiosError } from "axios";
import { parseApiError, getErrorMessage, isAuthError } from "./errors";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

function getBadRequestMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error) || !error.response) return null;

  const data = error.response.data;
  if (!data) return null;

  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;

  if (typeof data === "object") {
    const messages: string[] = [];
    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value)) {
        messages.push(...value);
      } else if (typeof value === "object") {
        messages.push(JSON.stringify(value));
      } else {
        messages.push(String(value));
      }
    }
    return messages.join("; ");
  }

  return null;
}

export const ADMIN_BRANCH_FILTER_KEY = "admin_branch_filter";

// Request interceptor: add JWT token + ADMIN branch filter
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const branchFilter = localStorage.getItem(ADMIN_BRANCH_FILTER_KEY);
  if (branchFilter && config.params?.branch === undefined) {
    config.params = { ...config.params, branch: branchFilter };
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const locale = localStorage.getItem("locale") || "en";

    // Handle authentication errors - redirect to login
    if (status === 401) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      window.location.href = "/#/login";
    }

    // Attach translated error info to error object for consumer handling
    const apiError = parseApiError(error, locale);
    (error as any).apiError = apiError;
    (error as any).userMessage = apiError.message;

    return Promise.reject(error);
  }
);

export type { ApiErrorInfo, ErrorType } from "./errors";
export { parseApiError, getErrorMessage, isAuthError, isValidationError, isNetworkError } from "./errors";

export function isAuthenticated() {
  return Boolean(localStorage.getItem("access_token"));
}

export async function login(username: string, password: string) {
  const response = await api.post("/auth/token/", { username, password });
  const { access, refresh } = response.data ?? {};
  if (access) localStorage.setItem("access_token", access);
  if (refresh) localStorage.setItem("refresh_token", refresh);
  return response.data;
}

export function logout() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  window.location.href = "/#/login";
}

export default api;
