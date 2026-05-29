import { resolveMediaDisplayUrl } from "./media";

export interface AuthUser {
  username: string;
  role: string;
  access_token: string;
  refresh_token: string;
  is_platform_admin?: boolean;
  school_id?: number | null;
  school_name?: string | null;
  school_name_th?: string | null;
  school_name_en?: string | null;
  school_logo_url?: string | null;
}

export function saveAuth(data: AuthUser) {
  localStorage.setItem("access_token", data.access_token);
  localStorage.setItem("refresh_token", data.refresh_token);
  localStorage.setItem("username", data.username);
  localStorage.setItem("role", data.role);
  localStorage.setItem(
    "is_platform_admin",
    data.is_platform_admin ? "1" : "0"
  );
  if (data.school_id != null) {
    localStorage.setItem("school_id", String(data.school_id));
  } else {
    localStorage.removeItem("school_id");
  }
  if (data.school_name) {
    localStorage.setItem("school_name", data.school_name);
  } else {
    localStorage.removeItem("school_name");
  }
  if (data.school_name_th) {
    localStorage.setItem("school_name_th", data.school_name_th);
  } else {
    localStorage.removeItem("school_name_th");
  }
  if (data.school_name_en) {
    localStorage.setItem("school_name_en", data.school_name_en);
  } else {
    localStorage.removeItem("school_name_en");
  }
  const logo = resolveMediaDisplayUrl(data.school_logo_url ?? null);
  if (logo) {
    localStorage.setItem("school_logo_url", logo);
  } else {
    localStorage.removeItem("school_logo_url");
  }
}

export function clearAuth() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("username");
  localStorage.removeItem("role");
  localStorage.removeItem("is_platform_admin");
  localStorage.removeItem("school_id");
  localStorage.removeItem("school_name");
  localStorage.removeItem("school_name_th");
  localStorage.removeItem("school_name_en");
  localStorage.removeItem("school_logo_url");
}

export function getSchoolNameTh(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("school_name_th") || getSchoolName();
}

export function getSchoolNameEn(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("school_name_en") || "";
}

export function getSchoolLogoUrl(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("school_logo_url") || "";
}

export function getSchoolName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("school_name") || "";
}

export function isAuthenticated(): boolean {
  return typeof window !== "undefined" && !!localStorage.getItem("access_token");
}

export function getRole(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("role") || "";
}

export function isPlatformAdmin(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("is_platform_admin") === "1";
}

export function isSchoolSuperAdmin(): boolean {
  return getRole() === "super_admin" && !isPlatformAdmin();
}

/** School admin or super_admin (not platform admin). */
export function canManageSchoolSettings(): boolean {
  if (isPlatformAdmin()) return false;
  const role = getRole();
  return role === "super_admin" || role === "admin";
}

export function canAccessAdminRoute(pathname: string): boolean {
  if (!isAuthenticated()) return false;
  if (isPlatformAdmin()) {
    return pathname === "/school-admins" || pathname.startsWith("/school-admins");
  }
  if (pathname.startsWith("/school-admins")) return false;
  const role = getRole();
  return role === "super_admin" || role === "admin";
}

export function getLoginRedirect(): string {
  if (isPlatformAdmin()) return "/school-admins";
  return "/dashboard";
}
