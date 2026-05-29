"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import StudentLinksEditor from "@/components/StudentLinksEditor";
import type { StudentLinkForm } from "@/lib/guardianRelationship";
import { useI18n } from "@/lib/i18n";
import { getApiErrorMessage } from "@/lib/validation";
import { showToast } from "@/lib/toast";

interface Props {
  parentId: number;
  parentName: string;
  initialLinks: StudentLinkForm[];
  onClose: () => void;
  onSaved: () => void;
}

export default function LinkStudentsModal({ parentId, parentName, initialLinks, onClose, onSaved }: Props) {
  const { t } = useI18n();
  const [links, setLinks] = useState<StudentLinkForm[]>(initialLinks);
  const [options, setOptions] = useState<{ id: number; label: string; sublabel?: string }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLinks(initialLinks);
  }, [initialLinks]);

  useEffect(() => {
    api.get("/students/options").then(({ data }) => {
      setOptions(
        data.map((s: { id: number; full_name: string; grade_level?: string; section?: string }) => ({
          id: s.id,
          label: s.full_name,
          sublabel: s.grade_level ? `${s.grade_level}/${s.section}` : undefined,
        }))
      );
    });
  }, []);

  const save = async () => {
    const invalid = links.some((l) => l.relationship_type === "other" && !l.relationship_other?.trim());
    if (invalid) {
      showToast.error(t.parent.relationshipOther);
      return;
    }
    setSaving(true);
    try {
      await api.put(`/parents/${parentId}/students`, { students: links });
      showToast.success(t.toast.linked);
      onSaved();
      onClose();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <h2 className="text-lg font-bold">{t.parent.linkStudent}</h2>
        <p className="mb-4 text-sm text-slate-500">{parentName}</p>
        <StudentLinksEditor
          links={links}
          onChange={setLinks}
          options={options}
          placeholder={t.parent.studentSearchPlaceholder}
        />
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">{t.common.cancel}</button>
          <button type="button" onClick={save} disabled={saving} className="btn-primary">
            {saving ? t.common.loading : t.common.save}
          </button>
        </div>
      </div>
    </div>
  );
}
