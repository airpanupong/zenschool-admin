"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { en } from "./locales/en";
import { th } from "./locales/th";
import type { Messages } from "./types";

export type Locale = "th" | "en";
export type { Messages };

const locales: Record<Locale, Messages> = { th, en };

type I18nContextValue = {
  locale: Locale;
  t: Messages;
  setLocale: (l: Locale) => void;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("th");

  useEffect(() => {
    const saved = localStorage.getItem("locale") as Locale | null;
    if (saved === "th" || saved === "en") setLocaleState(saved);
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("locale", l);
    document.documentElement.lang = l;
  }, []);

  return (
    <I18nContext.Provider value={{ locale, t: locales[locale], setLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function getAcceptLanguage(locale: Locale): string {
  return locale === "en" ? "en" : "th";
}

export function formatDateTime(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleString(locale === "en" ? "en-US" : "th-TH");
}

export function tCount(template: string, count: number): string {
  return template.replace("{count}", String(count));
}
