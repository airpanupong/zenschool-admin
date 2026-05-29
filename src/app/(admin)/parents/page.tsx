"use client";

import { useEffect, useState } from "react";
import { Plus, Clock, Mail, User } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import StudentLinksEditor from "@/components/StudentLinksEditor";
import LinkStudentsModal from "@/components/LinkStudentsModal";
import type { StudentLinkForm } from "@/lib/guardianRelationship";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import ActionButtons from "@/components/ActionButtons";
import LinkedNamesCell from "@/components/LinkedNamesCell";
import { useI18n } from "@/lib/i18n";
import { parentSchema, formatZodErrors, getApiErrorMessage, type ValidationKey } from "@/lib/validation";
import { showToast } from "@/lib/toast";

interface Parent {
  id: number;
  full_name: string;
  phone: string;
  status: string;
  students: string[];
  student_ids?: number[];
  parent_code: string;
}

const emptyForm = {
  first_name: "",
  last_name: "",
  first_name_en: "",
  last_name_en: "",
  phone: "",
  pid: "",
  student_links: [] as StudentLinkForm[],
};

export default function ParentsPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<Parent[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<{ id: number; email: string; parent_name: string | null }[]>([]);
  const [studentOptions, setStudentOptions] = useState<{ id: number; label: string; sublabel?: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [linkParent, setLinkParent] = useState<Parent | null>(null);
  const [actingId, setActingId] = useState<number | null>(null);

  const mapVal = (key: ValidationKey) => t.validation[key as keyof typeof t.validation] || t.validation.required;

  const setApproval = async (id: number, status: "approved" | "rejected") => {
    setActingId(id);
    try {
      await api.patch(`/parents/app-users/${id}/approve`, { approval_status: status });
      showToast.success(t.toast.saved);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    } finally {
      setActingId(null);
    }
  };

  const load = async () => {
    const [parRes, pendRes] = await Promise.all([
      api.get("/parents", { params: { page, page_size: pageSize, search: search || undefined } }),
      api.get("/parents/pending-approvals"),
    ]);
    setItems(parRes.data.items);
    setPages(parRes.data.pages);
    setPending(pendRes.data);
  };

  const loadStudents = async () => {
    const { data } = await api.get("/students/options");
    setStudentOptions(
      data.map((s: { id: number; full_name: string; grade_level?: string; section?: string }) => ({
        id: s.id,
        label: s.full_name,
        sublabel: s.grade_level ? `${s.grade_level}/${s.section}` : undefined,
      }))
    );
  };

  useEffect(() => { load(); loadStudents(); }, [page, pageSize, search]);

  const save = async () => {
    const { student_links, ...rest } = form;
    const payload = { ...rest, students: student_links };
    const parsed = parentSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error, mapVal));
      return;
    }
    try {
      if (editId) await api.patch(`/parents/${editId}`, parsed.data);
      else await api.post("/parents", parsed.data);
      showToast.success(t.toast.saved);
      setShowForm(false);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const inputCls = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";

  return (
    <div>
      <PageHeader
        title={t.parent.title}
        subtitle={t.parent.hint}
        action={<button type="button" onClick={() => { setEditId(null); setForm(emptyForm); setShowForm(true); }} className="btn-primary"><Plus size={18} />{t.parent.add}</button>}
      />
      {pending.length > 0 && (
        <section className="card mb-6 overflow-hidden border-amber-200/80">
          <div className="flex items-start gap-3 border-b border-amber-100 bg-amber-50/80 px-5 py-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Clock size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-amber-900">
                {t.parent.pendingApproval}
                <span className="ml-2 inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">
                  {pending.length}
                </span>
              </h3>
              <p className="mt-0.5 text-sm text-amber-800/80">{t.parent.pendingHint}</p>
            </div>
          </div>
          <ul className="divide-y divide-slate-100">
            {pending.map((p) => (
              <li key={p.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-slate-800">
                    <Mail size={16} className="shrink-0 text-slate-400" />
                    <span className="font-medium break-all">{p.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <User size={16} className="shrink-0 text-slate-400" />
                    <span>
                      {t.parent.pendingGuardian}:{" "}
                      <span className="font-medium text-slate-800">{p.parent_name || "—"}</span>
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 sm:justify-end">
                  <button
                    type="button"
                    disabled={actingId === p.id}
                    onClick={() => {
                      if (!window.confirm(t.parent.rejectConfirm.replace("{email}", p.email))) return;
                      setApproval(p.id, "rejected");
                    }}
                    className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    {t.parent.reject}
                  </button>
                  <button
                    type="button"
                    disabled={actingId === p.id}
                    onClick={() => setApproval(p.id, "approved")}
                    className="btn-primary !py-2"
                  >
                    {t.parent.approve}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <input placeholder={t.parent.searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} className={inputCls + " mb-4 max-w-xs"} />
      {showForm && (
        <div className="card mb-6 grid gap-4 p-6 md:grid-cols-2">
          <FormField label={t.student.firstName + " *"} error={errors.first_name}><input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className={inputCls} /></FormField>
          <FormField label={t.student.lastName + " *"} error={errors.last_name}><input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className={inputCls} /></FormField>
          <FormField label={t.schoolSettings.firstNameEn} error={errors.first_name_en}><input value={form.first_name_en} onChange={(e) => setForm({ ...form, first_name_en: e.target.value })} className={inputCls} /></FormField>
          <FormField label={t.schoolSettings.lastNameEn} error={errors.last_name_en}><input value={form.last_name_en} onChange={(e) => setForm({ ...form, last_name_en: e.target.value })} className={inputCls} /></FormField>
          <FormField label={t.student.phone + " *"} error={errors.phone}><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} maxLength={10} /></FormField>
          <FormField label={t.parent.pid + " *"} error={errors.pid}><input value={form.pid} onChange={(e) => setForm({ ...form, pid: e.target.value })} className={inputCls} maxLength={13} disabled={!!editId} /></FormField>
          <StudentLinksEditor
            label={t.parent.students}
            links={form.student_links}
            onChange={(student_links) => setForm({ ...form, student_links })}
            options={studentOptions}
            placeholder={t.parent.studentSearchPlaceholder}
          />
          <div className="col-span-full flex gap-2">
            <button type="button" onClick={save} className="btn-primary">{t.common.save}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t.common.cancel}</button>
          </div>
        </div>
      )}
      <DataTable
        columns={[
          { key: "full_name", header: t.parent.title },
          { key: "phone", header: t.student.phone },
          {
            key: "students",
            header: t.parent.students,
            render: (r) => (
              <LinkedNamesCell
                names={r.students || []}
                title={t.linkedNames.allStudents}
                empty={<span className="text-amber-600">{t.student.notLinked}</span>}
              />
            ),
          },
          { key: "parent_code", header: t.parent.parentCode },
          { key: "status", header: t.dashboard.status },
        ]}
        data={items}
        actions={(row) => (
          <ActionButtons
            onEdit={async () => {
              const { data } = await api.get(`/parents/${row.id}`);
              setEditId(row.id);
              setForm({
                first_name: data.first_name,
                last_name: data.last_name,
                first_name_en: data.first_name_en || "",
                last_name_en: data.last_name_en || "",
                phone: data.phone,
                pid: data.pid,
                student_links:
                  data.student_links?.map(
                    (l: { student_id: number; relationship_type: string; relationship_other?: string }) => ({
                      student_id: l.student_id,
                      relationship_type: l.relationship_type,
                      relationship_other: l.relationship_other,
                    })
                  ) ||
                  (data.student_ids || []).map((id: number) => ({ student_id: id, relationship_type: "other" })),
              });
              setShowForm(true);
            }}
            onLink={async () => {
              const { data } = await api.get(`/parents/${row.id}`);
              setLinkParent({
                ...row,
                student_links:
                  data.student_links?.map(
                    (l: { student_id: number; relationship_type: string; relationship_other?: string }) => ({
                      student_id: l.student_id,
                      relationship_type: l.relationship_type,
                      relationship_other: l.relationship_other,
                    })
                  ) ||
                  (data.student_ids || []).map((id: number) => ({ student_id: id, relationship_type: "other" })),
              });
            }}
            linkLabel={t.parent.linkStudent}
          />
        )}
      />
      <Pagination page={page} pages={pages} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      {linkParent && (
        <LinkStudentsModal
          parentId={linkParent.id}
          parentName={linkParent.full_name}
          initialLinks={(linkParent as Parent & { student_links?: StudentLinkForm[] }).student_links || []}
          onClose={() => setLinkParent(null)}
          onSaved={() => { showToast.success(t.toast.linked); load(); }}
        />
      )}
    </div>
  );
}
