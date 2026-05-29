"use client";

import { Eye, Pencil, Trash2, Link2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface Props {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onLink?: () => void;
  linkLabel?: string;
}

export default function ActionButtons({ onView, onEdit, onDelete, onLink, linkLabel }: Props) {
  const { t } = useI18n();
  const btn =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-slate-100";

  return (
    <div className="flex items-center gap-0.5">
      {onView && (
        <button type="button" onClick={onView} className={`${btn} text-slate-500 hover:text-blue-600`} title={t.common.view}>
          <Eye size={16} />
        </button>
      )}
      {onEdit && (
        <button type="button" onClick={onEdit} className={`${btn} text-slate-500 hover:text-blue-600`} title={t.common.edit}>
          <Pencil size={16} />
        </button>
      )}
      {onLink && (
        <button type="button" onClick={onLink} className={`${btn} text-slate-500 hover:text-indigo-600`} title={linkLabel}>
          <Link2 size={16} />
        </button>
      )}
      {onDelete && (
        <button type="button" onClick={onDelete} className={`${btn} text-slate-500 hover:text-red-600`} title={t.common.delete}>
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
}
