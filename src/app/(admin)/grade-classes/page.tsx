"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import ActionButtons from "@/components/ActionButtons";
import SearchSelect from "@/components/SearchSelect";
import type { SelectOption } from "@/components/MultiSelect";
import { useI18n } from "@/lib/i18n";
import { gradeClassSchema, formatZodErrors, getApiErrorMessage, type ValidationKey } from "@/lib/validation";
import { showToast } from "@/lib/toast";

interface TeacherOption {
  id: number;
  full_name: string;
  phone: string | null;
}

interface GradeClass {
  id: number;
  grade_level: string;
  section: string;
  homeroom_teacher_id: number | null;
  assistant_teacher_id: number | null;
  homeroom_teacher: string | null;
  assistant_teacher: string | null;
  status: string;
}

type GradeClassForm = {
  grade_level: string;
  section: string;
  homeroom_teacher_id: number;
  assistant_teacher_id: number;
  status: "active" | "inactive";
};

const emptyForm: GradeClassForm = {
  grade_level: "",
  section: "",
  homeroom_teacher_id: 0,
  assistant_teacher_id: 0,
  status: "active",
};

export default function GradeClassesPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<GradeClass[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<GradeClassForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mapVal = (key: ValidationKey) => t.validation[key as keyof typeof t.validation] || t.validation.required;

  const teacherOptions: SelectOption[] = useMemo(
    () =>
      teachers.map((tc) => ({
        id: tc.id,
        label: tc.full_name,
        sublabel: tc.phone || undefined,
      })),
    [teachers]
  );

  const loadTeachers = async () => {
    const { data } = await api.get("/teachers/options");
    setTeachers(data);
  };

  const load = async () => {
    const { data } = await api.get("/grade-classes", { params: { page, page_size: pageSize } });
    setItems(data.items);
    setPages(data.pages);
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  useEffect(() => {
    load();
  }, [page, pageSize]);

  const toPayload = () => ({
    grade_level: form.grade_level,
    section: form.section,
    status: form.status,
    homeroom_teacher_id: form.homeroom_teacher_id > 0 ? form.homeroom_teacher_id : null,
    assistant_teacher_id: form.assistant_teacher_id > 0 ? form.assistant_teacher_id : null,
  });

  const save = async () => {
    const parsed = gradeClassSchema.safeParse(toPayload());
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error, mapVal));
      return;
    }
    try {
      if (editId) await api.patch(`/grade-classes/${editId}`, parsed.data);
      else await api.post("/grade-classes", parsed.data);
      showToast.success(t.toast.saved);
      setShowForm(false);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const remove = async (id: number) => {
    if (!confirm(t.common.confirmDelete)) return;
    try {
      await api.delete(`/grade-classes/${id}`);
      showToast.success(t.toast.deleted);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setErrors({});
    setShowForm(true);
    loadTeachers();
  };

  const openEdit = (row: GradeClass) => {
    setEditId(row.id);
    setForm({
      grade_level: row.grade_level,
      section: row.section,
      homeroom_teacher_id: row.homeroom_teacher_id || 0,
      assistant_teacher_id: row.assistant_teacher_id || 0,
      status: row.status as "active" | "inactive",
    });
    setErrors({});
    setShowForm(true);
    loadTeachers();
  };

  const inputCls = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";

  return (
    <div>
      <PageHeader
        title={t.gradeClass.title}
        action={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus size={18} /> {t.gradeClass.add}
          </button>
        }
      />
      {showForm && (
        <div className="card mb-6 grid gap-4 p-6 md:grid-cols-2">
          <FormField label={t.gradeClass.gradeLevel + " *"} error={errors.grade_level}>
            <input value={form.grade_level} onChange={(e) => setForm({ ...form, grade_level: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.gradeClass.section + " *"} error={errors.section}>
            <input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className={inputCls} />
          </FormField>
          <div className="md:col-span-2">
            <SearchSelect
              label={t.gradeClass.homeroom}
              options={teacherOptions}
              value={form.homeroom_teacher_id}
              onChange={(id) => setForm({ ...form, homeroom_teacher_id: id })}
              placeholder={t.teacher.searchPlaceholder}
              emptyText={t.gradeClass.noTeachersHint}
              excludeIds={form.assistant_teacher_id > 0 ? [form.assistant_teacher_id] : []}
            />
          </div>
          <div className="md:col-span-2">
            <SearchSelect
              label={t.gradeClass.assistant}
              options={teacherOptions}
              value={form.assistant_teacher_id}
              onChange={(id) => setForm({ ...form, assistant_teacher_id: id })}
              placeholder={t.teacher.searchPlaceholder}
              emptyText={t.gradeClass.noTeachersHint}
              excludeIds={form.homeroom_teacher_id > 0 ? [form.homeroom_teacher_id] : []}
            />
          </div>
          <div className="col-span-full flex gap-2">
            <button type="button" onClick={save} className="btn-primary">{t.common.save}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t.common.cancel}</button>
          </div>
        </div>
      )}
      <DataTable
        columns={[
          { key: "grade_level", header: t.gradeClass.gradeLevel },
          { key: "section", header: t.gradeClass.section },
          { key: "homeroom_teacher", header: t.gradeClass.homeroom, render: (r) => r.homeroom_teacher || "—" },
          { key: "assistant_teacher", header: t.gradeClass.assistant, render: (r) => r.assistant_teacher || "—" },
          { key: "status", header: t.dashboard.status },
        ]}
        data={items}
        actions={(row) => (
          <ActionButtons onEdit={() => openEdit(row)} onDelete={() => remove(row.id)} />
        )}
      />
      <Pagination page={page} pages={pages} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
