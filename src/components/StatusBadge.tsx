"use client";

import { useI18n } from "@/lib/i18n";
import { getStatusStyle, normalizeStatusValue } from "@/lib/status";

interface Props {
  value: string | boolean | null | undefined;
  className?: string;
}

export default function StatusBadge({ value, className = "" }: Props) {
  const { t } = useI18n();
  const key = normalizeStatusValue(value);
  const label = t.status[key] ?? key;
  const style = getStatusStyle(key);

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {label}
    </span>
  );
}
