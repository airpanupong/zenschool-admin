"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Languages } from "lucide-react";
import { useI18n, type Locale } from "@/lib/i18n";
import { setApiLanguage } from "@/lib/api";

const OPTIONS: { value: Locale; flag: string; label: string }[] = [
  { value: "th", flag: "🇹🇭", label: "ไทย (TH)" },
  { value: "en", flag: "🇬🇧", label: "English (EN)" },
];

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const current = OPTIONS.find((o) => o.value === locale) ?? OPTIONS[0];

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const switchLang = (l: Locale) => {
    setLocale(l);
    setApiLanguage(l);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Languages size={18} className="shrink-0 text-slate-500" />
        <span className="text-base leading-none" aria-hidden>
          {current.flag}
        </span>
        <span className="flex-1 text-left font-medium">{current.value.toUpperCase()}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute bottom-full left-0 right-0 z-50 mb-1 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {OPTIONS.map((opt) => (
            <li key={opt.value} role="option" aria-selected={locale === opt.value}>
              <button
                type="button"
                onClick={() => switchLang(opt.value)}
                className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition hover:bg-blue-50 ${
                  locale === opt.value ? "bg-blue-50/80 font-medium text-blue-700" : "text-slate-700"
                }`}
              >
                <span className="text-base leading-none" aria-hidden>
                  {opt.flag}
                </span>
                <span>{opt.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
