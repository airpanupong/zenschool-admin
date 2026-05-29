"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import api from "@/lib/api";
import SummaryCard from "@/components/SummaryCard";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import PageHeader from "@/components/PageHeader";
import { useI18n, formatDateTime } from "@/lib/i18n";

interface Summary {
  total_students: number;
  registered_parents: number;
  registered_vehicles: number;
  today_pickups: number;
}

interface PickupRow {
  id: number;
  students: string;
  guardians: string;
  pickup_by: string;
  time: string;
  status: string;
}

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pickups, setPickups] = useState<PickupRow[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [gradeClassId, setGradeClassId] = useState("");
  const [pickupDate, setPickupDate] = useState(new Date().toISOString().split("T")[0]);
  const [grades, setGrades] = useState<{ id: number; grade_level: string; section: string }[]>([]);

  const load = async () => {
    const [sumRes, pickRes, gradeRes] = await Promise.all([
      api.get("/dashboard/summary"),
      api.get("/dashboard/pickups-today", {
        params: { page, page_size: pageSize, grade_class_id: gradeClassId || undefined, pickup_date: pickupDate },
      }),
      api.get("/grade-classes", { params: { page_size: 100 } }),
    ]);
    setSummary(sumRes.data);
    setPickups(pickRes.data.items);
    setPages(pickRes.data.pages);
    setGrades(gradeRes.data.items);
  };

  useEffect(() => {
    load();
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (typeof window !== "undefined" ? window.location.origin : "");
    const socket = io(socketUrl, { path: "/socket.io" });
    socket.emit("join_room", { room: "dashboard" });
    socket.on("pickup_update", () => load());
    return () => { socket.disconnect(); };
  }, [page, pageSize, gradeClassId, pickupDate]);

  const inputCls = "rounded-lg border border-slate-200 px-3 py-2 text-sm";

  return (
    <div>
      <PageHeader title={t.dashboard.title} />
      {summary && (
        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
          <SummaryCard title={t.dashboard.totalStudents} value={summary.total_students} variant="primary" />
          <SummaryCard title={t.dashboard.registeredParents} value={summary.registered_parents} variant="sky" />
          <SummaryCard title={t.dashboard.registeredVehicles} value={summary.registered_vehicles} variant="indigo" />
          <SummaryCard title={t.dashboard.todayPickups} value={summary.today_pickups} variant="amber" />
        </div>
      )}
      <h2 className="mb-4 text-lg font-semibold text-slate-800">{t.dashboard.pickupTable}</h2>
      <div className="mb-4 flex flex-wrap gap-3">
        <select value={gradeClassId} onChange={(e) => setGradeClassId(e.target.value)} className={inputCls}>
          <option value="">{t.common.allGrades}</option>
          {grades.map((g) => (
            <option key={g.id} value={g.id}>{g.grade_level} / {g.section}</option>
          ))}
        </select>
        <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className={inputCls} />
      </div>
      <DataTable
        columns={[
          { key: "students", header: t.dashboard.students },
          { key: "guardians", header: t.dashboard.guardians },
          { key: "pickup_by", header: t.dashboard.pickupBy },
          { key: "time", header: t.dashboard.time, render: (r) => formatDateTime(r.time, locale) },
          { key: "status", header: t.dashboard.status },
        ]}
        data={pickups}
      />
      <Pagination page={page} pages={pages} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
