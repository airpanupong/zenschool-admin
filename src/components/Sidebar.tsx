"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ChevronDown,
  School,
  GraduationCap,
  UserRound,
  Users,
  TrafficCone,
  Radio,
  Monitor,
  Truck,
  Map,
  History,
  LogOut,
  Shield,
  UserCog,
  Settings,
} from "lucide-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import {
  clearAuth,
  getRole,
  getSchoolLogoUrl,
  getSchoolNameEn,
  getSchoolNameTh,
  isPlatformAdmin,
  canManageSchoolSettings,
} from "@/lib/auth";
import api from "@/lib/api";
import { resolveMediaDisplayUrl } from "@/lib/media";
import { useI18n } from "@/lib/i18n";
import { useRouter } from "next/navigation";

type NavLink = { href: string; label: string; icon: React.ComponentType<{ size?: number; className?: string }> };

function NavItem({
  href,
  label,
  icon: Icon,
  active,
}: NavLink & { active: boolean }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
        active
          ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
          : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"
      }`}
    >
      <Icon size={18} className={active ? "text-white" : "text-slate-400"} />
      {label}
    </Link>
  );
}

function SubNavItem({ href, label, icon: Icon, active }: NavLink & { active: boolean }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg py-2 pl-9 pr-3 text-sm transition-all ${
        active
          ? "bg-blue-600 font-medium text-white shadow-md shadow-blue-600/25"
          : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"
      }`}
    >
      <Icon size={16} className={active ? "text-white" : "text-slate-400"} />
      {label}
    </Link>
  );
}

function CollapsibleGroup({
  label,
  icon: Icon,
  items,
  pathname,
  open,
  onToggle,
}: {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  items: NavLink[];
  pathname: string;
  open: boolean;
  onToggle: () => void;
}) {
  const childActive = items.some((i) => pathname.startsWith(i.href));

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
          childActive && !open
            ? "bg-blue-50 text-blue-700"
            : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
        }`}
      >
        <Icon size={18} className="text-slate-400" />
        <span className="flex-1 text-left">{label}</span>
        <ChevronDown
          size={16}
          className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          {items.map((item) => (
            <SubNavItem
              key={`${item.href}-${item.label}`}
              {...item}
              active={pathname.startsWith(item.href)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SchoolLogo({
  nameTh,
  nameEn,
  logoUrl,
}: {
  nameTh?: string;
  nameEn?: string;
  logoUrl?: string;
}) {
  return (
    <div className="flex flex-col items-center px-4 pt-6 pb-4">
      <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-amber-400 bg-slate-100">
        {logoUrl ? (
          <img src={logoUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-xl font-bold text-blue-800">{nameTh?.charAt(0) || "Z"}</span>
        )}
      </div>
      {nameEn ? (
        <p className="mt-2 max-w-[200px] text-center text-xs font-semibold text-amber-600">{nameEn}</p>
      ) : null}
      {nameTh ? (
        <p className="mt-0.5 max-w-[200px] text-center text-[11px] font-medium text-orange-600">{nameTh}</p>
      ) : null}
    </div>
  );
}

function roleLabel(role: string, t: ReturnType<typeof useI18n>["t"]): string {
  if (role === "super_admin") return t.user.roleSchoolSuperAdmin;
  if (role === "admin") return t.user.roleAdmin;
  if (role === "pda") return t.user.rolePda;
  if (role === "kiosk") return t.user.roleKiosk;
  if (role === "platform") return t.user.rolePlatform;
  return role;
}

export default function Sidebar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [schoolOpen, setSchoolOpen] = useState(true);
  const [trafficOpen, setTrafficOpen] = useState(true);
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("");
  const [nameTh, setNameTh] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const platform = isPlatformAdmin();
  const canSchoolSettings = canManageSchoolSettings();

  const schoolItems: NavLink[] = [
    { href: "/grade-classes", label: t.nav.gradeClasses, icon: School },
    { href: "/teachers", label: t.nav.teachers, icon: UserRound },
    { href: "/students", label: t.nav.students, icon: GraduationCap },
    { href: "/parents", label: t.nav.guardians, icon: Users },
  ];

  const trafficItems: NavLink[] = [
    { href: "/traffic", label: t.nav.liveTraffic, icon: Radio },
    { href: "/traffic/board", label: t.nav.trafficBoard, icon: Radio },
    { href: "/zones", label: t.nav.zone, icon: Map },
    { href: "/vehicles", label: t.nav.vehicles, icon: Truck },
  ];

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "");
    setNameTh(getSchoolNameTh());
    setNameEn(getSchoolNameEn());
    setLogoUrl(getSchoolLogoUrl());
    const r = getRole();
    setRole(platform ? "platform" : r);
    if (!platform) {
      api
        .get<{ name_th: string; name_en: string | null; logo_url: string | null; logo_asset_id?: number | null }>(
          "/schools/me"
        )
        .then(({ data }) => {
          setNameTh(data.name_th);
          setNameEn(data.name_en || "");
          const logo = resolveMediaDisplayUrl(data.logo_url, data.logo_asset_id) || "";
          setLogoUrl(logo);
          localStorage.setItem("school_name_th", data.name_th);
          localStorage.setItem("school_name_en", data.name_en || "");
          if (logo) localStorage.setItem("school_logo_url", logo);
          else localStorage.removeItem("school_logo_url");
        })
        .catch(() => {});
    }
  }, [platform]);

  useEffect(() => {
    if (schoolItems.some((i) => pathname.startsWith(i.href))) setSchoolOpen(true);
    if (trafficItems.some((i) => pathname.startsWith(i.href))) setTrafficOpen(true);
  }, [pathname]);

  const logout = () => {
    clearAuth();
    router.push("/login");
  };

  const displayName = username
    ? username
        .split(/[._-]/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "—";

  return (
    <aside className="flex w-[260px] shrink-0 flex-col border-r border-slate-200 bg-white">
      <SchoolLogo nameTh={platform ? undefined : nameTh} nameEn={platform ? undefined : nameEn} logoUrl={platform ? undefined : logoUrl} />
      <div className="mx-4 border-b border-slate-200" />

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {platform ? (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.nav.platform}
            </p>
            <NavItem
              href="/school-admins"
              label={t.nav.schoolAdmins}
              icon={Shield}
              active={pathname.startsWith("/school-admins")}
            />
          </div>
        ) : (
          <>
            <div>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {t.nav.general}
              </p>
              <NavItem
                href="/dashboard"
                label={t.nav.dashboard}
                icon={LayoutDashboard}
                active={pathname === "/dashboard"}
              />
              {canSchoolSettings && (
                <NavItem
                  href="/school-settings"
                  label={t.nav.schoolSettings}
                  icon={Settings}
                  active={pathname.startsWith("/school-settings")}
                />
              )}
            </div>

            <div>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {t.nav.management}
              </p>
              <div className="space-y-1">
                <CollapsibleGroup
                  label={t.nav.school}
                  icon={School}
                  items={schoolItems}
                  pathname={pathname}
                  open={schoolOpen}
                  onToggle={() => setSchoolOpen((o) => !o)}
                />
                <CollapsibleGroup
                  label={t.nav.traffic}
                  icon={TrafficCone}
                  items={trafficItems}
                  pathname={pathname}
                  open={trafficOpen}
                  onToggle={() => setTrafficOpen((o) => !o)}
                />
                <NavItem
                  href="/history"
                  label={t.nav.pickupHistory}
                  icon={History}
                  active={pathname.startsWith("/history")}
                />
                <NavItem
                  href="/users"
                  label={t.nav.users}
                  icon={UserCog}
                  active={pathname.startsWith("/users")}
                />
              </div>
            </div>
          </>
        )}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-3">
          <LanguageSwitcher />
        </div>
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-sm font-bold text-white">
            {displayName.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-700">{displayName}</p>
            <p className="truncate text-xs text-slate-400">
              {nameTh || roleLabel(role, t)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-500 bg-red-50 hover:bg-red-100 hover:text-red-700 transition"
        >
          <LogOut size={16} />
          {t.common.logout}
        </button>
      </div>
    </aside>
  );
}
