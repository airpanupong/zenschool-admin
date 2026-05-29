"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, History, RefreshCw, UserRound } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import PageHeader from "@/components/PageHeader";
import LinkedNamesCell from "@/components/LinkedNamesCell";
import { useI18n, formatDateTime } from "@/lib/i18n";
import {
  densityBadgeClasses,
  densityBarColor,
  densityCardClasses,
  type DensityLevel,
} from "@/lib/traffic";

interface ZoneCard {
  id: number;
  name: string;
  zone_code: string;
  online_count: number;
  density_level: DensityLevel;
  density_label_th: string;
  density_label_en: string;
}

interface HistoryPoint {
  recorded_at: string;
  count: number;
  level: DensityLevel;
}

interface VehicleEntry {
  id: number;
  guardian_name: string;
  guardian_phone: string | null;
  vehicle_registration: string | null;
  vehicle_color: string | null;
  students: string[];
  zone_name: string | null;
  entered_at: string;
}

export default function TrafficPage() {
  const { t, locale } = useI18n();
  const [zones, setZones] = useState<ZoneCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedZone, setSelectedZone] = useState<ZoneCard | null>(null);
  const [historyDate, setHistoryDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [historyPoints, setHistoryPoints] = useState<HistoryPoint[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [entries, setEntries] = useState<VehicleEntry[]>([]);
  const [entryPage, setEntryPage] = useState(1);
  const [entryPages, setEntryPages] = useState(1);
  const [entryPageSize, setEntryPageSize] = useState(20);
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [entrySearch, setEntrySearch] = useState("");

  const densityLabel = (z: ZoneCard) => (locale === "en" ? z.density_label_en : z.density_label_th);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/traffic/overview");
      setZones(data.zones || []);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (zone: ZoneCard, date: string) => {
    setHistoryLoading(true);
    try {
      const { data } = await api.get("/traffic/density-history", {
        params: { zone_id: zone.id, date },
      });
      setHistoryPoints(data.points || []);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadEntries = useCallback(async () => {
    const { data } = await api.get("/traffic/vehicle-entries", {
      params: {
        page: entryPage,
        page_size: entryPageSize,
        date: entryDate,
        search: entrySearch || undefined,
      },
    });
    setEntries(data.items || []);
    setEntryPages(data.pages || 1);
  }, [entryPage, entryPageSize, entryDate, entrySearch]);

  useEffect(() => {
    loadOverview();
    const id = setInterval(loadOverview, 10000);
    return () => clearInterval(id);
  }, [loadOverview]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    if (selectedZone) loadHistory(selectedZone, historyDate);
  }, [selectedZone, historyDate, loadHistory]);

  const openHistory = (z: ZoneCard) => {
    setSelectedZone(z);
    setHistoryDate(new Date().toISOString().split("T")[0]);
  };

  const maxHistoryCount = Math.max(1, ...historyPoints.map((p) => p.count));

  const inputCls = "rounded-lg border border-slate-200 px-3 py-2 text-sm";

  return (
    <div>
      <PageHeader
        title={t.traffic.title}
        subtitle={t.traffic.subtitle}
        action={
          <button type="button" onClick={loadOverview} className="btn-secondary" disabled={loading}>
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            {t.traffic.refresh}
          </button>
        }
      />

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          {t.traffic.zoneDensity}
        </h2>
        {zones.length === 0 && !loading ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            {t.traffic.noZones}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {zones.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => openHistory(z)}
                className={`card text-left border-2 p-5 transition hover:shadow-md ${densityCardClasses(z.density_level)} ${
                  selectedZone?.id === z.id ? "ring-2 ring-blue-500" : ""
                }`}
              >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-800">{z.name}</p>
                    <p className="text-xs text-slate-500">{z.zone_code}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${densityBadgeClasses(z.density_level)}`}
                  >
                    {densityLabel(z)}
                  </span>
                </div>
                <p className="text-3xl font-bold text-slate-800">{z.online_count}</p>
                <p className="mt-1 text-xs text-slate-500">{t.traffic.peopleOnline}</p>
                <p className="mt-3 flex items-center gap-1 text-xs font-medium text-blue-600">
                  <History size={14} />
                  {t.traffic.viewHistory}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedZone && (
        <section className="card mb-8 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                {t.traffic.densityHistory} — {selectedZone.name}
              </h2>
              <p className="text-sm text-slate-500">{t.traffic.densityHistoryHint}</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={historyDate}
                onChange={(e) => setHistoryDate(e.target.value)}
                className={inputCls}
              />
              <button type="button" onClick={() => setSelectedZone(null)} className="btn-secondary">
                {t.common.cancel}
              </button>
            </div>
          </div>
          {historyLoading ? (
            <p className="py-8 text-center text-sm text-slate-400">{t.common.loading}</p>
          ) : historyPoints.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">{t.traffic.noHistory}</p>
          ) : (
            <div className="flex h-48 items-end gap-1 overflow-x-auto border-b border-slate-100 pb-2">
              {historyPoints.map((p, i) => (
                <div
                  key={`${p.recorded_at}-${i}`}
                  className="flex min-w-[12px] flex-1 flex-col items-center justify-end gap-1"
                  title={`${formatDateTime(p.recorded_at, locale)}: ${p.count}`}
                >
                  <div
                    className={`w-full min-h-[4px] rounded-t ${densityBarColor(p.level)}`}
                    style={{ height: `${Math.max(8, (p.count / maxHistoryCount) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
          )}
          {historyPoints.length > 0 && (
            <div className="mt-4 max-h-48 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500">
                    <th className="py-2">{t.common.date}</th>
                    <th>{t.traffic.peopleOnline}</th>
                    <th>{t.dashboard.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...historyPoints].reverse().slice(0, 20).map((p) => (
                    <tr key={p.recorded_at}>
                      <td className="py-2">{formatDateTime(p.recorded_at, locale)}</td>
                      <td>{p.count}</td>
                      <td>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${densityBadgeClasses(p.level)}`}
                        >
                          {
                            {
                              low: t.traffic.densityLow,
                              medium: t.traffic.densityMedium,
                              high: t.traffic.densityHigh,
                            }[p.level] ?? p.level
                          }
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">{t.traffic.vehicleEntries}</h2>
            <p className="text-sm text-slate-500">{t.traffic.vehicleEntriesHint}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className={inputCls} />
            <input
              placeholder={t.traffic.searchEntry}
              value={entrySearch}
              onChange={(e) => setEntrySearch(e.target.value)}
              className={inputCls + " min-w-[200px]"}
            />
          </div>
        </div>
        <DataTable
          columns={[
            {
              key: "guardian_name",
              header: t.nav.guardians,
              render: (r) => (
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500">
                    <UserRound size={20} />
                  </div>
                  <span className="font-medium text-blue-700">{r.guardian_name}</span>
                </div>
              ),
            },
            {
              key: "guardian_phone",
              header: t.student.phone,
              render: (r) => r.guardian_phone || "—",
            },
            {
              key: "vehicle_registration",
              header: t.vehicle.registration,
              render: (r) =>
                r.vehicle_registration ? (
                  <span>
                    {r.vehicle_registration}
                    {r.vehicle_color && (
                      <span className="ml-2 text-slate-500">({r.vehicle_color})</span>
                    )}
                  </span>
                ) : (
                  "—"
                ),
            },
            {
              key: "students",
              header: t.parent.students,
              render: (r) => (
                <LinkedNamesCell names={r.students || []} title={t.linkedNames.allStudents} empty="—" />
              ),
            },
            { key: "zone_name", header: t.nav.zone, render: (r) => r.zone_name || "—" },
            {
              key: "entered_at",
              header: t.traffic.enteredAt,
              render: (r) => formatDateTime(r.entered_at, locale),
            },
          ]}
          data={entries}
          actions={() => (
            <button type="button" className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600" title={t.common.view}>
              <Eye size={16} />
            </button>
          )}
        />
        <Pagination
          page={entryPage}
          pages={entryPages}
          pageSize={entryPageSize}
          onPageChange={setEntryPage}
          onPageSizeChange={setEntryPageSize}
        />
      </section>
    </div>
  );
}
