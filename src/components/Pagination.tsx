"use client";

import { useI18n } from "@/lib/i18n";

interface Props {
  page: number;
  pages: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
}

export default function Pagination({ page, pages, pageSize, onPageChange, onPageSizeChange }: Props) {
  const { t } = useI18n();

  return (
    <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <span>{t.pagination.show}</span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="rounded-lg border border-slate-200 px-2 py-1"
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <span>{t.pagination.perPage}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40 hover:bg-slate-50"
        >
          {t.pagination.prev}
        </button>
        <span className="px-2">
          {t.pagination.page} {page} / {pages || 1}
        </span>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40 hover:bg-slate-50"
        >
          {t.pagination.next}
        </button>
      </div>
    </div>
  );
}
