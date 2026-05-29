"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import StatusBadge from "@/components/StatusBadge";

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
}

interface Props<T> {
  columns: Column<T>[];
  data: T[];
  actions?: (row: T) => ReactNode;
}

function renderCell<T>(row: T, c: Column<T>): ReactNode {
  if (c.render) return c.render(row);
  const raw = (row as Record<string, unknown>)[c.key];
  if (c.key === "status") return <StatusBadge value={raw as string} />;
  if (c.key === "is_active") return <StatusBadge value={raw as boolean} />;
  return String(raw ?? "");
}

export default function DataTable<T extends { id?: number }>({ columns, data, actions }: Props<T>) {
  const { t } = useI18n();

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                {c.header}
              </th>
            ))}
            {actions && (
              <th className="w-[1%] whitespace-nowrap px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide">
                {t.common.actions}
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (actions ? 1 : 0)} className="py-12 text-center text-slate-400">
                {t.common.noData}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={(row as { id?: number }).id ?? i} className="transition hover:bg-blue-50/40">
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-3 text-slate-700">
                    {renderCell(row, c)}
                  </td>
                ))}
                {actions && (
                  <td className="px-4 py-3">
                    <div className="flex justify-center">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
