"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import DataTable from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import LinkedNamesCell from "@/components/LinkedNamesCell";
import { useI18n } from "@/lib/i18n";
import { getApiErrorMessage } from "@/lib/validation";
import { showToast } from "@/lib/toast";

interface Vehicle {
  id: number;
  registration: string;
  color: string;
  owner_name: string | null;
  students: string[];
}

export default function VehiclesPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<Vehicle[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [searchOwner, setSearchOwner] = useState("");
  const [parents, setParents] = useState<{ id: number; full_name: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ registration: "", color: "", owner_id: 0 });

  const load = async () => {
    const [vehRes, parRes] = await Promise.all([
      api.get("/vehicles", { params: { page, page_size: pageSize, search: search || undefined, search_owner: searchOwner || undefined } }),
      api.get("/parents", { params: { page_size: 100 } }),
    ]);
    setItems(vehRes.data.items);
    setPages(vehRes.data.pages);
    setParents(parRes.data.items);
  };

  useEffect(() => { load(); }, [page, pageSize, search, searchOwner]);

  const save = async () => {
    if (!form.registration || !form.color || !form.owner_id) {
      showToast.error(t.validation.required);
      return;
    }
    try {
      await api.post("/vehicles", { ...form, owner_id: Number(form.owner_id) });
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
        title={t.vehicle.title}
        subtitle={t.vehicle.hint}
        action={
          <button type="button" onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={18} /> {t.vehicle.add}
          </button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <input placeholder={t.vehicle.searchRegistration} value={search} onChange={(e) => setSearch(e.target.value)} className={inputCls + " max-w-xs"} />
        <input placeholder={t.vehicle.searchOwner} value={searchOwner} onChange={(e) => setSearchOwner(e.target.value)} className={inputCls + " max-w-xs"} />
      </div>
      {showForm && (
        <div className="card mb-6 grid gap-4 p-6 md:grid-cols-2">
          <FormField label={t.vehicle.registration + " *"}>
            <input value={form.registration} onChange={(e) => setForm({ ...form, registration: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.vehicle.color + " *"}>
            <input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label={t.vehicle.owner + " *"} className="md:col-span-2">
            <select value={form.owner_id} onChange={(e) => setForm({ ...form, owner_id: Number(e.target.value) })} className={inputCls}>
              <option value={0}>{t.vehicle.selectOwner}</option>
              {parents.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </FormField>
          <div className="flex gap-2 md:col-span-2">
            <button type="button" onClick={save} className="btn-primary">{t.common.save}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t.common.cancel}</button>
          </div>
        </div>
      )}
      <DataTable
        columns={[
          { key: "registration", header: t.vehicle.registration },
          { key: "color", header: t.vehicle.color },
          { key: "owner_name", header: t.vehicle.owner },
          {
            key: "students",
            header: t.vehicle.students,
            render: (r) => (
              <LinkedNamesCell
                names={r.students || []}
                title={t.linkedNames.allStudents}
                empty="—"
              />
            ),
          },
        ]}
        data={items}
      />
      <Pagination page={page} pages={pages} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
