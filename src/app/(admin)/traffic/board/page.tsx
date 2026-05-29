"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, RefreshCw, UserRound } from "lucide-react";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { getSchoolNameTh, getSchoolNameEn } from "@/lib/auth";
import { resolveMediaDisplayUrl } from "@/lib/media";

type BoardStatus = "incoming" | "arrived" | "departing";

type BoardStudent = {
  name: string;
  grade_label: string | null;
  photo_url: string | null;
};

type BoardItem = {
  id: string;
  status: BoardStatus;
  students: BoardStudent[];
  license_plate: string;
  license_province: string | null;
  vehicle_color: string | null;
  picked_by_name: string | null;
  updated_at: string;
};

type BoardResponse = {
  items: BoardItem[];
  counts: Record<BoardStatus, number>;
  updated_at: string;
  demo?: boolean;
};

const STATUS_TABS: BoardStatus[] = ["incoming", "arrived", "departing"];

const STATUS_DOT: Record<BoardStatus, string> = {
  incoming: "bg-amber-500",
  arrived: "bg-sky-500",
  departing: "bg-emerald-500",
};

const STATUS_BADGE: Record<BoardStatus, string> = {
  incoming: "border-amber-200 bg-amber-50 text-amber-800",
  arrived: "border-sky-200 bg-sky-50 text-sky-800",
  departing: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

function plateDotClass(color: string | null | undefined): string {
  const c = (color || "").toLowerCase();
  if (c.includes("แดง") || c === "red") return "bg-red-500";
  if (c.includes("ขาว") || c === "white") return "bg-white border border-slate-300";
  return "bg-amber-400";
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function StudentAvatar({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  const src = resolveMediaDisplayUrl(photoUrl);
  const initial = name.charAt(0).toUpperCase();

  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={48}
        height={48}
        className="h-12 w-12 shrink-0 rounded-full object-cover bg-slate-100 ring-2 ring-white"
        unoptimized
      />
    );
  }

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 ring-2 ring-white">
      {initial ? (
        <span className="text-lg font-bold">{initial}</span>
      ) : (
        <UserRound size={22} className="text-slate-400" />
      )}
    </div>
  );
}

export default function TrafficBoardPage() {
  const { t, locale } = useI18n();
  const clock = useClock();
  const [tab, setTab] = useState<BoardStatus>("incoming");
  const [data, setData] = useState<BoardResponse | null>(null);
  const [liveOn, setLiveOn] = useState(true);
  const [demoOn, setDemoOn] = useState(true);
  const [connected, setConnected] = useState(true);
  const [loading, setLoading] = useState(true);

  const schoolName =
    locale === "en" && getSchoolNameEn() ? getSchoolNameEn() : getSchoolNameTh() || "—";

  const statusLabel = (s: BoardStatus) => {
    const map: Record<BoardStatus, string> = {
      incoming: t.traffic.boardIncoming,
      arrived: t.traffic.boardArrived,
      departing: t.traffic.boardDeparting,
    };
    return map[s];
  };

  const load = useCallback(async () => {
    if (!liveOn) return;
    try {
      const { data: res } = await api.get<BoardResponse>("/traffic/pickup-board", {
        params: { demo: demoOn },
      });
      setData(res);
      setConnected(true);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, [liveOn, demoOn]);

  useEffect(() => {
    if (!liveOn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void load();
    const id = setInterval(() => void load(), 10000);
    return () => clearInterval(id);
  }, [load, liveOn]);

  const isOnline = liveOn && connected;
  const counts = data?.counts ?? { incoming: 0, arrived: 0, departing: 0 };
  const filtered = (data?.items ?? []).filter((i) => i.status === tab);

  const lastUpdate = data?.updated_at
    ? new Date(data.updated_at).toLocaleTimeString(locale === "en" ? "en-GB" : "th-TH")
    : "—";

  return (
    <div className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-white text-slate-900">
      <header className="border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Link
              href="/traffic"
              className="mt-1 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              title={t.traffic.boardTitle}
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{t.traffic.boardTitle}</h1>
              <p className="text-sm text-slate-500">{schoolName}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void load()}
              disabled={!liveOn}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <RefreshCw size={14} className={loading && liveOn ? "animate-spin" : ""} />
              {t.traffic.refresh}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={demoOn}
              onClick={() => setDemoOn((v) => !v)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                demoOn
                  ? "border-violet-300 bg-violet-50 text-violet-800"
                  : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {demoOn ? t.traffic.boardDemoOn : t.traffic.boardDemoOff}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={liveOn}
              onClick={() => setLiveOn((v) => !v)}
              className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                liveOn
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${isOnline ? "bg-emerald-500" : "bg-red-500"}`}
              />
              {liveOn ? t.traffic.boardLiveOn : t.traffic.boardLiveOff}
            </button>

            <div className="text-right">
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {clock.toLocaleTimeString(locale === "en" ? "en-GB" : "th-TH")}
              </p>
              <p className="text-xs text-slate-500">
                {clock.toLocaleDateString(locale === "en" ? "en-GB" : "th-TH", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>
      </header>

      {demoOn ? (
        <div className="border-b border-violet-200 bg-violet-50 px-6 py-2 text-center text-sm font-semibold text-violet-800">
          {t.traffic.boardDemoBanner}
        </div>
      ) : null}

      <div className="flex gap-1 border-b border-slate-200 bg-slate-50/80 px-6">
        {STATUS_TABS.map((s) => {
          const active = tab === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setTab(s)}
              className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition ${
                active
                  ? "border-sky-600 text-sky-700 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[s]}`} />
              <span>{counts[s] ?? 0}</span>
              <span>{statusLabel(s)}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-[1fr_auto_auto] gap-4 border-b border-slate-200 bg-slate-50 px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        <span>{t.traffic.boardColStudent}</span>
        <span className="min-w-[200px] text-center">{t.traffic.boardColPlate}</span>
        <span className="min-w-[140px] text-right">{t.traffic.boardColStatus}</span>
      </div>

      <main className="flex-1 overflow-y-auto bg-slate-50/40 px-6 py-3">
        {!liveOn ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <p className="text-lg font-medium">{t.traffic.boardPaused}</p>
            <p className="mt-1 text-sm">{t.traffic.boardPausedHint}</p>
          </div>
        ) : loading && !data ? (
          <p className="py-16 text-center text-slate-500">{t.common.loading}</p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <span className="mb-3 text-4xl">🚗</span>
            <p>{t.traffic.boardEmpty}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {filtered.map((row) => (
              <li
                key={row.id}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm"
              >
                <div className="min-w-0 space-y-3">
                  {row.students.map((st, idx) => (
                    <div key={`${row.id}-${idx}`} className="flex items-center gap-3">
                      <StudentAvatar name={st.name} photoUrl={st.photo_url} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{st.name}</span>
                          {st.grade_label ? (
                            <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                              {st.grade_label}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                  {row.picked_by_name ? (
                    <p className="pl-[60px] text-xs text-slate-500">
                      {t.traffic.boardPicker}: {row.picked_by_name}
                    </p>
                  ) : null}
                </div>
                <div className="min-w-[200px] text-center">
                  <div className="flex items-center justify-center gap-2">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${plateDotClass(row.vehicle_color)}`} />
                    <span className="text-2xl font-bold tracking-wide text-slate-900">
                      {row.license_plate}
                    </span>
                  </div>
                  {row.license_province ? (
                    <p className="mt-0.5 text-xs text-slate-500">{row.license_province}</p>
                  ) : null}
                </div>
                <div className="min-w-[140px] text-right">
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_BADGE[row.status]}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${STATUS_DOT[row.status]}`} />
                    {statusLabel(row.status)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-2.5 text-xs text-slate-500">
        <span>{t.traffic.boardFooter}</span>
        <span>
          {t.traffic.boardLastUpdate}: {liveOn ? lastUpdate : "—"}
        </span>
      </footer>
    </div>
  );
}
