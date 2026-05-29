"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import ActionButtons from "@/components/ActionButtons";
import { useI18n } from "@/lib/i18n";
import { teacherSchema, formatZodErrors, getApiErrorMessage, type ValidationKey } from "@/lib/validation";
import { showToast } from "@/lib/toast";

interface Teacher {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string | null;
  status: string;
}

export default function TeachersPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<Teacher[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ first_name: "", last_name: "", phone: "", status: "active" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mapVal = (key: ValidationKey) => t.validation[key as keyof typeof t.validation] || t.validation.required;

  const load = async () => {
    const { data } = await api.get("/teachers", {
      params: { page, page_size: pageSize, search: search || undefined },
    });
    setItems(data.items);
    setPages(data.pages);
  };

  useEffect(() => {
    load();
  }, [page, pageSize, search]);

  const save = async () => {
    const parsed = teacherSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error, mapVal));
      return;
    }
    const payload = {
      ...parsed.data,
      phone: parsed.data.phone || null,
    };
    try {
      if (editId) await api.patch(`/teachers/${editId}`, payload);
      else await api.post("/teachers", payload);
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
      await api.delete(`/teachers/${id}`);
      showToast.success(t.toast.deleted);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const openCreate = () => {
    setEditId(null);
    setForm({ first_name: "", last_name: "", phone: "", status: "active" });
    setErrors({});
    setShowForm(true);
  };

  const openEdit = (row: Teacher) => {
    setEditId(row.id);
    setForm({
      first_name: row.first_name,
      last_name: row.last_name,
      phone: row.phone || "",
      status: row.status,
    });
    setErrors({});
    setShowForm(true);
  };

  const inputCls = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";

  return (
    <div>
      <PageHeader
        title={t.teacher.title}
        action={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus size={18} /> {t.teacher.add}
          </button>
        }
      />
      <input
        placeholder={t.teacher.searchPlaceholder}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className={inputCls + " mb-4 max-w-xs"}
      />
      {showForm && (
        <div className="card mb-6 grid gap-4 p-6 md:grid-cols-2">
          <FormField label={t.teacher.firstName + " *"} error={errors.first_name}>
            <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.teacher.lastName + " *"} error={errors.last_name}>
            <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.student.phone} error={errors.phone}>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} maxLength={10} />
          </FormField>
          <FormField label={t.dashboard.status}>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
              <option value="active">{t.common.active}</option>
              <option value="inactive">{t.common.inactive}</option>
            </select>
          </FormField>
          <div className="col-span-full flex gap-2">
            <button type="button" onClick={save} className="btn-primary">{t.common.save}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t.common.cancel}</button>
          </div>
        </div>
      )}
      <DataTable
        columns={[
          { key: "full_name", header: t.teacher.title },
          { key: "phone", header: t.student.phone },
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
