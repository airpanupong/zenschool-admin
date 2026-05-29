"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { ParentLinkForm, RelationshipTypeOption } from "@/lib/guardianRelationship";
import { relationshipLabel } from "@/lib/guardianRelationship";

interface Option {
  id: number;
  label: string;
  sublabel?: string;
}

interface Props {
  label?: string;
  links: ParentLinkForm[];
  onChange: (links: ParentLinkForm[]) => void;
  options: Option[];
  placeholder?: string;
}

export default function GuardianLinksEditor({ label, links, onChange, options, placeholder }: Props) {
  const { locale, t } = useI18n();
  const [types, setTypes] = useState<RelationshipTypeOption[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get("/parents/relationship-types").then(({ data }) => setTypes(data));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const usedIds = new Set(links.map((l) => l.parent_id));
  const available = useMemo(() => {
    const q = query.trim().toLowerCase();
    return options.filter((o) => {
      if (usedIds.has(o.id)) return false;
      if (!q) return true;
      return o.label.toLowerCase().includes(q) || o.sublabel?.toLowerCase().includes(q);
    });
  }, [options, usedIds, query]);

  const optionById = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const addParent = (id: number) => {
    onChange([...links, { parent_id: id, relationship_type: "father" }]);
    setQuery("");
    setOpen(false);
  };

  const updateLink = (parentId: number, patch: Partial<ParentLinkForm>) => {
    onChange(links.map((l) => (l.parent_id === parentId ? { ...l, ...patch } : l)));
  };

  const removeLink = (parentId: number) => {
    onChange(links.filter((l) => l.parent_id !== parentId));
  };

  return (
    <div className="col-span-full">
      {label && <p className="mb-2 text-sm font-medium text-slate-700">{label}</p>}
      <div className="space-y-3">
        {links.map((link) => {
          const opt = optionById.get(link.parent_id);
          return (
            <div key={link.parent_id} className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-800">{opt?.label ?? `#${link.parent_id}`}</p>
                  {opt?.sublabel && <p className="text-xs text-slate-500">{opt.sublabel}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => removeLink(link.parent_id)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  aria-label={t.common.delete}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block text-xs text-slate-600">
                  {t.student.relationshipToChild}
                  <select
                    value={link.relationship_type}
                    onChange={(e) =>
                      updateLink(link.parent_id, {
                        relationship_type: e.target.value,
                        relationship_other: e.target.value === "other" ? link.relationship_other : undefined,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {types.map((rt) => (
                      <option key={rt.value} value={rt.value}>
                        {locale === "en" ? rt.label_en : rt.label_th}
                      </option>
                    ))}
                  </select>
                </label>
                {link.relationship_type === "other" && (
                  <label className="block text-xs text-slate-600">
                    {t.student.relationshipOther}
                    <input
                      value={link.relationship_other || ""}
                      onChange={(e) => updateLink(link.parent_id, { relationship_other: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      placeholder={t.student.relationshipOtherPlaceholder}
                    />
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div ref={rootRef} className="relative mt-3">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder || t.student.guardianSearchPlaceholder}
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
        />
        {open && available.length > 0 && (
          <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
            {available.slice(0, 20).map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left text-sm hover:bg-blue-50"
                  onClick={() => addParent(o.id)}
                >
                  <span className="font-medium">{o.label}</span>
                  {o.sublabel && <span className="ml-2 text-slate-500">{o.sublabel}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {links.length > 0 && types.length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          {links
            .map((l) => {
              const name = optionById.get(l.parent_id)?.label ?? "";
              const rel = relationshipLabel(types, l.relationship_type, locale, l.relationship_other);
              return `${name} (${rel})`;
            })
            .join(", ")}
        </p>
      )}
    </div>
  );
}
