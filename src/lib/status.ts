/** Tailwind classes for status badge (bg, text, ring). */
export function getStatusStyle(value: string): string {
  const styles: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-800 ring-emerald-600/25",
    inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
    pending: "bg-amber-50 text-amber-800 ring-amber-500/30",
    picked_up: "bg-emerald-50 text-emerald-800 ring-emerald-600/25",
    cancelled: "bg-red-50 text-red-700 ring-red-600/25",
    approved: "bg-emerald-50 text-emerald-800 ring-emerald-600/25",
    rejected: "bg-red-50 text-red-700 ring-red-600/25",
  };
  return styles[value] ?? "bg-slate-100 text-slate-600 ring-slate-500/20";
}

export function normalizeStatusValue(raw: unknown): string {
  if (raw === true || raw === "true") return "active";
  if (raw === false || raw === "false") return "inactive";
  return String(raw ?? "").toLowerCase();
}
