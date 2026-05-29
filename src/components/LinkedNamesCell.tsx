"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useI18n, tCount } from "@/lib/i18n";

interface Props {
  names: string[];
  title: string;
  empty?: React.ReactNode;
  nameClassName?: string;
}

export default function LinkedNamesCell({
  names,
  title,
  empty,
  nameClassName = "font-medium text-slate-800",
}: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  if (!names?.length) {
    return <>{empty ?? null}</>;
  }

  if (names.length === 1) {
    return <span className={nameClassName}>{names[0]}</span>;
  }

  const moreCount = names.length - 1;

  return (
    <>
      <div>
        <span className={nameClassName}>{names[0]}</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-0.5 block text-left text-sm text-slate-500 transition hover:text-blue-600 hover:underline"
        >
          {tCount(t.linkedNames.more, moreCount)}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            className="card w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="linked-names-title"
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <h2 id="linked-names-title" className="text-lg font-bold text-slate-800">
                {title}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label={t.common.cancel}
              >
                <X size={20} />
              </button>
            </div>
            <ul className="max-h-64 space-y-2 overflow-y-auto">
              {names.map((name) => (
                <li
                  key={name}
                  className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  {name}
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary mt-4 w-full">
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
