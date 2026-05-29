"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import ActionButtons from "@/components/ActionButtons";
import { useI18n } from "@/lib/i18n";
import { isPlatformAdmin } from "@/lib/auth";
import { userSchema, formatZodErrors, getApiErrorMessage, type ValidationKey } from "@/lib/validation";
import { showToast } from "@/lib/toast";

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  is_active: boolean;
}

export default function UsersPage() {
  const { t } = useI18n();
  const router = useRouter();

  useEffect(() => {
    if (isPlatformAdmin()) router.replace("/school-admins");
  }, [router]);
  const [items, setItems] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "admin" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resetId, setResetId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const mapVal = (key: ValidationKey) => t.validation[key as keyof typeof t.validation] || t.validation.required;

  const load = async () => {
    const { data } = await api.get("/users");
    setItems(data);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    const parsed = userSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error, mapVal));
      return;
    }
    try {
      await api.post("/users", parsed.data);
      showToast.success(t.toast.saved);
      setShowForm(false);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const resetPassword = async () => {
    if (!resetId || newPassword.length < 6) {
      showToast.error(t.validation.minPassword);
      return;
    }
    try {
      await api.post(`/auth/admin-reset-password/${resetId}?new_password=${newPassword}`);
      showToast.success(t.toast.passwordResetAdmin);
      setResetId(null);
      setNewPassword("");
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const remove = async (id: number) => {
    if (!confirm(t.user.confirmDelete)) return;
    try {
      await api.delete(`/users/${id}`);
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
        title={t.user.staffTitle}
        subtitle={t.user.staffSubtitle}
        action={
          <button type="button" onClick={() => { setShowForm(true); setErrors({}); }} className="btn-primary">
            <Plus size={18} /> {t.user.add}
          </button>
        }
      />
      {showForm && (
        <div className="card mb-6 grid gap-4 p-6 md:grid-cols-2">
          <FormField label={t.user.username + " *"} error={errors.username}>
            <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.user.email + " *"} error={errors.email}>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.user.password + " *"} error={errors.password}>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.user.role}>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputCls}>
              <option value="admin">{t.user.roleAdmin}</option>
              <option value="pda">{t.user.rolePda}</option>
              <option value="kiosk">{t.user.roleKiosk}</option>
            </select>
          </FormField>
          <div className="flex gap-2 md:col-span-2">
            <button type="button" onClick={save} className="btn-primary">{t.common.save}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t.common.cancel}</button>
          </div>
        </div>
      )}
      {resetId && (
        <div className="card mb-4 flex flex-wrap items-center gap-2 border-amber-200 bg-amber-50 p-4">
          <FormField label={t.common.newPassword} className="min-w-[200px] flex-1">
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} />
          </FormField>
          <button type="button" onClick={resetPassword} className="btn-primary">{t.common.resetPassword}</button>
          <button type="button" onClick={() => setResetId(null)} className="btn-secondary">{t.common.cancel}</button>
        </div>
      )}
      <DataTable
        columns={[
          { key: "username", header: t.user.username },
          { key: "email", header: t.user.email },
          { key: "role", header: t.user.role },
          { key: "is_active", header: t.dashboard.status },
        ]}
        data={items}
        actions={(row) => (
          <ActionButtons
            onEdit={() => setResetId(row.id)}
            onDelete={row.role !== "super_admin" ? () => remove(row.id) : undefined}
          />
        )}
      />
    </div>
  );
}
