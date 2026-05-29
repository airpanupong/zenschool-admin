"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import GuardianLinksEditor from "@/components/GuardianLinksEditor";
import LinkGuardiansModal from "@/components/LinkGuardiansModal";
import type { ParentLinkForm } from "@/lib/guardianRelationship";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import ActionButtons from "@/components/ActionButtons";
import LinkedNamesCell from "@/components/LinkedNamesCell";
import { useI18n } from "@/lib/i18n";
import {
  studentSchema,
  formatZodErrors,
  formatZodErrorMessages,
  getApiErrorMessage,
  type ValidationKey,
} from "@/lib/validation";
import { showToast } from "@/lib/toast";
import { resolveMediaDisplayUrl } from "@/lib/media";

interface Student {
  id: number;
  student_code: string;
  full_name: string;
  phone: string | null;
  photo_url?: string | null;
  grade_level?: string | null;
  section?: string | null;
  guardians: string[];
  parent_ids?: number[];
  status: string;
}

const emptyForm = {
  student_code: "",
  first_name: "",
  last_name: "",
  first_name_en: "",
  last_name_en: "",
  phone: "",
  grade_class_id: 0,
  status: "active" as const,
  parent_links: [] as ParentLinkForm[],
};

export default function StudentsPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<Student[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [gradeClassId, setGradeClassId] = useState("");
  const [status, setStatus] = useState("");
  const [grades, setGrades] = useState<{ id: number; grade_level: string; section: string }[]>([]);
  const [parentOptions, setParentOptions] = useState<{ id: number; label: string; sublabel?: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoCurrentUrl, setPhotoCurrentUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorList, setErrorList] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [linkStudent, setLinkStudent] = useState<Student | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const mapVal = (key: ValidationKey) => {
    const m = t.validation;
    if (key === "phone") return m.phone;
    return m[key as keyof typeof m] || m.required;
  };

  const load = async () => {
    const [stuRes, gradeRes] = await Promise.all([
      api.get("/students", {
        params: { page, page_size: pageSize, search: search || undefined, grade_class_id: gradeClassId || undefined, status: status || undefined },
      }),
      api.get("/grade-classes", { params: { page_size: 100 } }),
    ]);
    setItems(stuRes.data.items);
    setPages(stuRes.data.pages);
    setGrades(gradeRes.data.items);
  };

  const loadParents = async () => {
    const { data } = await api.get("/parents/options");
    setParentOptions(
      data.map((p: { id: number; full_name: string; phone: string; pid: string }) => ({
        id: p.id,
        label: p.full_name,
        sublabel: `${p.phone} · ${p.pid}`,
      }))
    );
  };

  useEffect(() => {
    load();
    loadParents();
  }, [page, pageSize, search, gradeClassId, status]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setPhotoCurrentUrl(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setErrors({});
    setErrorList([]);
    setShowForm(true);
    loadParents();
  };

  const openEdit = async (row: Student) => {
    const { data } = await api.get(`/students/${row.id}`);
    setEditId(row.id);
    setForm({
      student_code: data.student_code || "",
      first_name: data.first_name,
      last_name: data.last_name,
      first_name_en: data.first_name_en || "",
      last_name_en: data.last_name_en || "",
      phone: data.phone || "",
      grade_class_id: data.grade_class_id,
      status: data.status,
      parent_links:
        data.parent_links?.map((l: { parent_id: number; relationship_type: string; relationship_other?: string }) => ({
          parent_id: l.parent_id,
          relationship_type: l.relationship_type,
          relationship_other: l.relationship_other,
        })) ||
        (data.parent_ids || []).map((id: number) => ({ parent_id: id, relationship_type: "other" })),
    });
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setPhotoCurrentUrl(resolveMediaDisplayUrl(data.photo_url));
    setErrors({});
    setErrorList([]);
    setShowForm(true);
    loadParents();
  };

  const fieldLabels: Record<string, string> = {
    student_code: t.student.code,
    first_name: t.student.firstName,
    last_name: t.student.lastName,
    first_name_en: t.schoolSettings.firstNameEn,
    last_name_en: t.schoolSettings.lastNameEn,
    phone: t.student.phone,
    grade_class_id: t.student.gradeClass,
    parent_links: t.student.guardians,
    form: t.common.error,
  };

  const onPhotoChange = (file: File | null) => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const save = async () => {
    if (saving) return;
    const { parent_links, ...rest } = form;
    const payload = {
      ...rest,
      student_code: rest.student_code.trim(),
      first_name: rest.first_name.trim(),
      last_name: rest.last_name.trim(),
      first_name_en: rest.first_name_en?.trim() || "",
      last_name_en: rest.last_name_en?.trim() || "",
      phone: rest.phone.trim(),
      grade_class_id: Number(form.grade_class_id),
      parents: parent_links,
    };
    const parsed = studentSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors = formatZodErrors(parsed.error, mapVal);
      const messages = formatZodErrorMessages(parsed.error, mapVal, fieldLabels);
      setErrors(nextErrors);
      setErrorList(messages);
      showToast.error(messages[0] || t.common.formCheckFields);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setSaving(true);
    setErrors({});
    setErrorList([]);
    try {
      const saved = editId
        ? (await api.patch<{ id: number }>(`/students/${editId}`, parsed.data)).data
        : (await api.post<{ id: number }>("/students", parsed.data)).data;
      if (!saved?.id) {
        throw new Error("Invalid response");
      }
      if (photoFile) {
        const fd = new FormData();
        fd.append("file", photoFile);
        await api.post(`/students/${saved.id}/photo`, fd);
      }
      showToast.success(t.toast.saved);
      setShowForm(false);
      setPhotoFile(null);
      setPhotoCurrentUrl(null);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm(t.common.confirmDelete)) return;
    try {
      await api.delete(`/students/${id}`);
      showToast.success(t.toast.deleted);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const inputCls = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";

  return (
    <div>
      <PageHeader
        title={t.student.title}
        subtitle={t.student.hint}
        action={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus size={18} /> {t.student.add}
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-end gap-4">
        <FormField label={t.common.search} className="min-w-[200px] flex-1 max-w-xs">
          <input
            placeholder={t.student.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label={t.student.gradeClass} className="w-full max-w-[180px]">
          <select value={gradeClassId} onChange={(e) => setGradeClassId(e.target.value)} className={inputCls}>
            <option value="">{t.common.allGrades}</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>{g.grade_level}/{g.section}</option>
            ))}
          </select>
        </FormField>
        <FormField label={t.dashboard.status} className="w-full max-w-[140px]">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
            <option value="">{t.common.all}</option>
            <option value="active">{t.common.active}</option>
            <option value="inactive">{t.common.inactive}</option>
          </select>
        </FormField>
      </div>

      {showForm && (
        <div ref={formRef} className="card mb-6 grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
          {errorList.length > 0 && (
            <div className="col-span-full rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <p className="font-semibold">{t.common.formCheckFields}</p>
              <ul className="mt-2 list-inside list-disc space-y-1">
                {errorList.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          )}
          <FormField label={t.student.code + " *"} error={errors.student_code}>
            <input
              value={form.student_code}
              onChange={(e) => setForm({ ...form, student_code: e.target.value })}
              className={inputCls}
              placeholder="เช่น 65010001"
            />
          </FormField>
          <FormField label={t.student.firstName + " *"} error={errors.first_name}>
            <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.student.lastName + " *"} error={errors.last_name}>
            <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.schoolSettings.firstNameEn} error={errors.first_name_en}>
            <input value={form.first_name_en} onChange={(e) => setForm({ ...form, first_name_en: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.schoolSettings.lastNameEn} error={errors.last_name_en}>
            <input value={form.last_name_en} onChange={(e) => setForm({ ...form, last_name_en: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.student.phone} error={errors.phone}>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} placeholder="0812345678" maxLength={10} />
          </FormField>
          <FormField label={t.student.gradeClass + " *"} error={errors.grade_class_id}>
            <select value={form.grade_class_id} onChange={(e) => setForm({ ...form, grade_class_id: Number(e.target.value) })} className={inputCls}>
              <option value={0}>{t.common.selectPlaceholder}</option>
              {grades.map((g) => (
                <option key={g.id} value={g.id}>{g.grade_level}/{g.section}</option>
              ))}
            </select>
          </FormField>
          <FormField label="รูปนักเรียน" className="md:col-span-2">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 overflow-hidden rounded-full bg-slate-100">
                {photoPreview || photoCurrentUrl ? (
                  <img
                    src={photoPreview || photoCurrentUrl || ""}
                    alt="student"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                    No image
                  </div>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
                className={inputCls}
              />
            </div>
          </FormField>
          <div className="col-span-full">
            <GuardianLinksEditor
              label={t.student.guardians}
              links={form.parent_links}
              onChange={(parent_links) => setForm({ ...form, parent_links })}
              options={parentOptions}
              placeholder={t.student.guardianSearchPlaceholder}
            />
            {errors.parent_links ? (
              <p className="mt-1 text-xs text-red-500">{errors.parent_links}</p>
            ) : null}
          </div>
          <div className="col-span-full flex gap-2">
            <button type="button" onClick={() => void save()} disabled={saving} className="btn-primary disabled:opacity-60">
              {saving ? t.common.saving : t.common.save}
            </button>
            <button type="button" onClick={() => setShowForm(false)} disabled={saving} className="btn-secondary">
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}

      <DataTable
        columns={[
          { key: "student_code", header: t.student.code },
          {
            key: "full_name",
            header: t.student.title,
            render: (r) => {
              const grade =
                r.grade_level && r.section ? ` (${r.grade_level}/${r.section})` : "";
              return (
                <span>
                  {r.full_name}
                  {grade && <span className="text-slate-500">{grade}</span>}
                </span>
              );
            },
          },
          { key: "phone", header: t.student.phone },
          {
            key: "guardians",
            header: t.student.guardians,
            render: (r) => (
              <LinkedNamesCell
                names={r.guardians || []}
                title={t.linkedNames.allGuardians}
                nameClassName="font-medium text-blue-700"
                empty={<span className="text-amber-600">{t.student.notLinked}</span>}
              />
            ),
          },
          { key: "status", header: t.dashboard.status },
        ]}
        data={items}
        actions={(row) => (
          <ActionButtons
            onEdit={() => openEdit(row)}
            onLink={async () => {
              const { data } = await api.get(`/students/${row.id}`);
              setLinkStudent({
                ...row,
                parent_links:
                  data.parent_links?.map(
                    (l: { parent_id: number; relationship_type: string; relationship_other?: string }) => ({
                      parent_id: l.parent_id,
                      relationship_type: l.relationship_type,
                      relationship_other: l.relationship_other,
                    })
                  ) ||
                  (data.parent_ids || []).map((id: number) => ({ parent_id: id, relationship_type: "other" })),
              });
            }}
            linkLabel={t.student.linkGuardian}
            onDelete={() => remove(row.id)}
          />
        )}
      />
      <Pagination page={page} pages={pages} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />

      {linkStudent && (
        <LinkGuardiansModal
          studentId={linkStudent.id}
          studentName={linkStudent.full_name}
          initialLinks={
            (linkStudent as Student & { parent_links?: ParentLinkForm[] }).parent_links || []
          }
          onClose={() => setLinkStudent(null)}
          onSaved={() => { showToast.success(t.toast.linked); load(); }}
        />
      )}
    </div>
  );
}
