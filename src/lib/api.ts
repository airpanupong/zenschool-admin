import axios, { AxiosHeaders, type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { getAcceptLanguage, type Locale } from "@/lib/i18n";
import { clearAuth, saveAuth, type AuthUser } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

export const api = axios.create({ baseURL: API_URL });

/** Bare client for /auth/refresh — avoids interceptor loops. */
const authClient = axios.create({ baseURL: API_URL });

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem("refresh_token");
  if (!refreshToken) return null;
  try {
    const locale = (localStorage.getItem("locale") as Locale) || "th";
    const { data } = await authClient.post<AuthUser>("/auth/refresh", {
      refresh_token: refreshToken,
    }, {
      headers: { "Accept-Language": getAcceptLanguage(locale) },
    });
    saveAuth(data);
    return data.access_token;
  } catch {
    return null;
  }
}

export function setApiLanguage(locale: Locale) {
  api.defaults.headers.common["Accept-Language"] = getAcceptLanguage(locale);
}

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const headers = AxiosHeaders.from(config.headers);
    const token = localStorage.getItem("access_token")?.trim();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    const locale = (localStorage.getItem("locale") as Locale) || "th";
    headers.set("Accept-Language", getAcceptLanguage(locale));
    if (config.data instanceof FormData) {
      headers.delete("Content-Type");
    }
    config.headers = headers;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const detail = String(
      (error.response?.data as { detail?: string; message?: string } | undefined)?.detail
        ?? (error.response?.data as { message?: string } | undefined)?.message
        ?? ""
    );
    const authRequired =
      error.response?.status === 401
      || (error.response?.status === 403 && /not authenticated/i.test(detail));
    if (
      authRequired &&
      typeof window !== "undefined" &&
      original &&
      !original._retry &&
      !original.url?.includes("/auth/login") &&
      !original.url?.includes("/auth/refresh")
    ) {
      original._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const token = await refreshPromise;
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
      clearAuth();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
