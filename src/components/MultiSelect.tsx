"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { useI18n, tCount } from "@/lib/i18n";

export interface SelectOption {
  id: number;
  label: string;
  sublabel?: string;
}

interface Props {
  label: string;
  options: SelectOption[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  emptyText?: string;
  className?: string;
}

export default function MultiSelect({
  label,
  options,
  selectedIds,
  onChange,
  placeholder,
  emptyText,
  className = "col-span-2",
}: Props) {
  const { t } = useI18n();
  const [q, setQ] = useState("");

  const searchPh = placeholder ?? t.multiSelect.search;
  const emptyPh = emptyText ?? t.multiSelect.empty;
  const term = q.trim().toLowerCase();
  const showResults = term.length > 0;

  const selectedOptions = useMemo(
    () => options.filter((o) => selectedIds.includes(o.id)),
    [options, selectedIds]
  );

  const filtered = useMemo(() => {
    if (!term) return [];
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(term) ||
        o.sublabel?.toLowerCase().includes(term)
    );
  }, [options, term]);

  const toggle = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const remove = (id: number) => {
    onChange(selectedIds.filter((x) => x !== id));
  };

  return (
    <div className={className}>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {selectedOptions.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {selectedOptions.map((o) => (
            <span
              key={o.id}
              className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800"
            >
              {o.label}
              <button
                type="button"
                onClick={() => remove(o.id)}
                className="rounded-full p-0.5 hover:bg-blue-200"
                aria-label={t.common.cancel}
              >
                <X size={12} />
              </button>
            </span>
          ))}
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
            filtered.map((o) => {
              const picked = selectedIds.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggle(o.id)}
                  className={`flex w-full cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-left transition ${
                    picked ? "bg-blue-100 ring-1 ring-blue-300" : "hover:bg-white"
                  }`}
                >
                  <span
                    className={`mt-1.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 ${
                      picked ? "border-blue-600 bg-blue-600" : "border-slate-300 bg-white"
                    }`}
                    aria-hidden
                  >
                    {picked && (
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </span>
                  <span>
                    <span className="text-sm font-medium text-slate-700">{o.label}</span>
                    {o.sublabel && (
                      <span className="block text-xs text-slate-400">{o.sublabel}</span>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
      {!showResults && (
        <p className="mt-1.5 text-xs text-slate-400">
          {selectedOptions.length > 0
            ? tCount(t.multiSelect.selected, selectedOptions.length)
            : t.multiSelect.searchFirst}
        </p>
      )}
      {showResults && (
        <p className="mt-1 text-xs text-slate-400">
          {tCount(t.multiSelect.selected, selectedIds.length)}
        </p>
      )}
    </div>
  );
}
