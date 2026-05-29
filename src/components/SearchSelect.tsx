"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { SelectOption } from "@/components/MultiSelect";

interface Props {
  label: string;
  options: SelectOption[];
  value: number;
  onChange: (id: number) => void;
  placeholder?: string;
  emptyText?: string;
  excludeIds?: number[];
}

export default function SearchSelect({
  label,
  options,
  value,
  onChange,
  placeholder,
  emptyText,
  excludeIds = [],
}: Props) {
  const { t } = useI18n();
  const [q, setQ] = useState("");

  const searchPh = placeholder ?? t.teacher.searchPlaceholder;
  const emptyPh = emptyText ?? t.multiSelect.empty;
  const term = q.trim().toLowerCase();
  const showResults = term.length > 0;

  const selected = options.find((o) => o.id === value);

  const filtered = useMemo(() => {
    if (!term) return [];
    return options.filter((o) => {
      if (excludeIds.includes(o.id) && o.id !== value) return false;
      return (
        o.label.toLowerCase().includes(term) ||
        o.sublabel?.toLowerCase().includes(term)
      );
    });
  }, [options, term, excludeIds, value]);

  const pick = (id: number) => {
    onChange(value === id ? 0 : id);
    setQ("");
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {selected && value > 0 && (
        <div className="mb-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
            {selected.label}
            <button
              type="button"
              onClick={() => onChange(0)}
              className="rounded-full p-0.5 hover:bg-blue-200"
              aria-label={t.common.cancel}
            >
              <X size={12} />
            </button>
          </span>
        </div>
      )}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={searchPh}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      {showResults && (
        <div className="mt-2 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2">
          {filtered.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-400">{emptyPh}</p>
          ) : (
            filtered.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => pick(o.id)}
                className={`flex w-full cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-left transition ${
                  value === o.id ? "bg-blue-100 ring-1 ring-blue-300" : "hover:bg-white"
                }`}
              >
                <span
                  className={`mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                    value === o.id ? "border-blue-600 bg-blue-600" : "border-slate-300 bg-white"
                  }`}
                  aria-hidden
                />
                <span>
                  <span className="text-sm font-medium text-slate-700">{o.label}</span>
                  {o.sublabel && (
                    <span className="block text-xs text-slate-400">{o.sublabel}</span>
                  )}
                </span>
              </button>
            ))
          )}
        </div>
      )}
      {!showResults && !selected && (
        <p className="mt-1.5 text-xs text-slate-400">{t.multiSelect.searchFirst}</p>
      )}
    </div>
  );
}
