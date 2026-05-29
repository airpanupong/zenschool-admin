"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import { useI18n } from "@/lib/i18n";
import { getApiErrorMessage } from "@/lib/validation";
import { showToast } from "@/lib/toast";
import { canManageSchoolSettings } from "@/lib/auth";
import { resolveMediaDisplayUrl, uploadMedia } from "@/lib/media";
import { useRouter } from "next/navigation";

type SchoolSettings = {
  id: number;
  code: string | null;
  name_th: string;
  name_en: string | null;
  logo_url: string | null;
  logo_asset_id: number | null;
};

export default function SchoolSettingsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [data, setData] = useState<SchoolSettings | null>(null);
  const [nameTh, setNameTh] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const { data: res } = await api.get<SchoolSettings>("/schools/me");
    setData(res);
    setNameTh(res.name_th);
    setNameEn(res.name_en || "");
    setCode(res.code || "");
  };

  useEffect(() => {
    if (!canManageSchoolSettings()) {
      router.replace("/dashboard");
      return;
    }
    void load();
  }, [router]);

  const save = async () => {
    setSaving(true);
    try {
      const { data: res } = await api.patch("/schools/me", {
        name_th: nameTh.trim(),
        name_en: nameEn.trim() || null,
        code: code.trim() || null,
      });
      setData(res);
      localStorage.setItem("school_name", res.name_th);
      localStorage.setItem("school_name_th", res.name_th);
      localStorage.setItem("school_name_en", res.name_en || "");
      const logo = resolveMediaDisplayUrl(res.logo_url, res.logo_asset_id);
      if (logo) localStorage.setItem("school_logo_url", logo);
      else localStorage.removeItem("school_logo_url");
      showToast.success(t.toast.saved);
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    } finally {
      setSaving(false);
    }
  };

  const onLogoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("logo_file", file);
      await uploadMedia(form);
      const { data: res } = await api.get<SchoolSettings>("/schools/me");
      setData(res);
      const logo = resolveMediaDisplayUrl(res.logo_url, res.logo_asset_id);
      if (logo) localStorage.setItem("school_logo_url", logo);
      else localStorage.removeItem("school_logo_url");
      showToast.success(t.toast.saved);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const detail = getApiErrorMessage(err, "");
      if (status === 401 || /not authenticated/i.test(detail)) {
        showToast.error(t.schoolSettings.uploadSessionExpired);
      } else if (status === 403 && /แพลตฟอร์ม|platform admin/i.test(detail)) {
        showToast.error(t.schoolSettings.uploadPlatformForbidden);
      } else {
        showToast.error(detail || t.common.error);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const removeLogo = async () => {
    if (!data?.logo_asset_id) return;
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await api.delete(`/media/${data.logo_asset_id}`);
      await load();
      localStorage.removeItem("school_logo_url");
      showToast.success(t.toast.deleted);
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const inputCls = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";

  if (!data) {
    return <p className="text-slate-500">{t.common.loading}</p>;
  }

  const logoSrc = resolveMediaDisplayUrl(data.logo_url, data.logo_asset_id);

  return (
    <div>
      <PageHeader title={t.schoolSettings.title} subtitle={t.schoolSettings.subtitle} />
      <div className="card max-w-xl space-y-6 p-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-400 bg-slate-100">
            {logoSrc ? (
              <img src={logoSrc} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-2xl font-bold text-slate-400">{nameTh.charAt(0)}</span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-slate-700">{t.schoolSettings.logo}</p>
            <label className="btn-secondary inline-flex cursor-pointer">
              {uploading ? t.common.loading : t.schoolSettings.uploadLogo}
              <input type="file" accept="image/*" className="hidden" onChange={onLogoPick} disabled={uploading} />
            </label>
            {data.logo_asset_id ? (
              <button type="button" onClick={() => void removeLogo()} className="text-sm text-red-600 hover:underline">
                {t.common.delete}
              </button>
            ) : null}
            <p className="text-xs text-slate-500">{t.schoolSettings.logoHint}</p>
          </div>
        </div>

        <FormField label={t.schoolSettings.nameTh}>
          <input value={nameTh} onChange={(e) => setNameTh(e.target.value)} className={inputCls} />
        </FormField>
        <FormField label={t.schoolSettings.nameEn}>
          <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={inputCls} />
        </FormField>
        <FormField label={t.schoolSettings.code}>
          <input value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} />
        </FormField>

        <button type="button" onClick={() => void save()} disabled={saving} className="btn-primary">
          {saving ? t.common.loading : t.common.save}
        </button>
      </div>
    </div>
  );
}
