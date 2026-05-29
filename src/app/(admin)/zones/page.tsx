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
import { getApiErrorMessage } from "@/lib/validation";
import { showToast } from "@/lib/toast";

interface Zone {
  id: number;
  name: string;
  zone_code: string;
  online_count: number;
  status: string;
}

export default function ZonesPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<Zone[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", zone_code: "", camera_api_url: "mock", status: "active" });

  const load = async () => {
    const { data } = await api.get("/zones", { params: { page, page_size: pageSize } });
    setItems(data.items);
    setPages(data.pages);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [page, pageSize]);

  const save = async () => {
    try {
      await api.post("/zones", form);
      showToast.success(t.toast.saved);
      setShowForm(false);
      load();
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const remove = async (id: number) => {
    if (!confirm(t.zone.confirmDelete)) return;
    try {
      await api.delete(`/zones/${id}`);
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
        title={t.zone.title}
        subtitle={t.zone.hint}
        action={
          <button type="button" onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={18} /> {t.zone.add}
          </button>
        }
      />
      {showForm && (
        <div className="card mb-6 grid gap-4 p-6 md:grid-cols-2">
          <FormField label={t.zone.name + " *"}>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
          </FormField>
          {/* <FormField label={t.zone.zoneCode + " *"}>
            <input value={form.zone_code} onChange={(e) => setForm({ ...form, zone_code: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.zone.cameraApi} className="md:col-span-2">
            <input value={form.camera_api_url} onChange={(e) => setForm({ ...form, camera_api_url: e.target.value })} className={inputCls} placeholder={t.zone.cameraMock} />
          </FormField> */}
          <div className="flex gap-2 md:col-span-2">
            <button type="button" onClick={save} className="btn-primary">{t.common.save}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t.common.cancel}</button>
          </div>
        </div>
      )}
      <DataTable
        columns={[
          { key: "name", header: t.zone.name },
       
          { key: "online_count", header: t.zone.onlineCount },
          { key: "status", header: t.dashboard.status },
        ]}
        data={items}
        actions={(row) => <ActionButtons onDelete={() => remove(row.id)} />}
      />
      <Pagination page={page} pages={pages} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
