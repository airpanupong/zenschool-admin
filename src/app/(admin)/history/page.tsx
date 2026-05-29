"use client";

import { useEffect, useState } from "react";
import { FileSpreadsheet, FileText } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import PageHeader from "@/components/PageHeader";
import { useI18n, formatDateTime } from "@/lib/i18n";

interface HistoryRow {
  id: number;
  picked_at: string;
  student_name: string;
  parent_name: string | null;
  method: string;
  status: string;
}

export default function HistoryPage() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<HistoryRow[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchStudent, setSearchStudent] = useState("");
  const [searchGuardian, setSearchGuardian] = useState("");

  const load = async () => {
    const { data } = await api.get("/pickups/history", {
      params: {
        page, page_size: pageSize,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        search_student: searchStudent || undefined,
        search_guardian: searchGuardian || undefined,
      },
    });
    setItems(data.items);
    setPages(data.pages);
  };

  useEffect(() => { load(); }, [page, pageSize, startDate, endDate, searchStudent, searchGuardian]);

  const exportUrl = (type: "excel" | "pdf") => {
    const params = new URLSearchParams({ start_date: startDate, end_date: endDate });
    const base = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    window.open(`${base}/reports/export/${type}?${params}`, "_blank");
  };

  const inputCls = "rounded-lg border border-slate-200 px-3 py-2 text-sm";

  return (
    <div>
      <PageHeader
        title={t.history.title}
        action={
          <div className="flex gap-2">
            <button type="button" onClick={() => exportUrl("excel")} className="btn-secondary">
              <FileSpreadsheet size={16} /> {t.common.exportExcel}
            </button>
            <button type="button" onClick={() => exportUrl("pdf")} className="btn-secondary">
              <FileText size={16} /> {t.common.exportPdf}
            </button>
          </div>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputCls} />
        <input placeholder={t.history.searchStudent} value={searchStudent} onChange={(e) => setSearchStudent(e.target.value)} className={inputCls + " min-w-[180px]"} />
        <input placeholder={t.history.searchGuardian} value={searchGuardian} onChange={(e) => setSearchGuardian(e.target.value)} className={inputCls + " min-w-[180px]"} />
      </div>
      <DataTable
        columns={[
          { key: "picked_at", header: t.common.date, render: (r) => formatDateTime(r.picked_at, locale) },
          { key: "student_name", header: t.dashboard.students },
          { key: "parent_name", header: t.history.pickupBy },
          { key: "method", header: t.common.method },
          { key: "status", header: t.dashboard.status },
        ]}
        data={items}
      />
      <Pagination page={page} pages={pages} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
