"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import api, { setApiLanguage } from "@/lib/api";
import { saveAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import FormField from "@/components/FormField";
import { loginSchema, formatZodErrors, getApiErrorMessage, type ValidationKey } from "@/lib/validation";
import { showToast } from "@/lib/toast";

export default function LoginPage() {
  const router = useRouter();
  const { t, locale, setLocale } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const mapVal = (key: ValidationKey) => {
    const m = t.validation;
    if (key === "email") return m.email;
    if (key === "phone") return m.phone;
    if (key === "minPassword") return m.minPassword;
    return m.required;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error, mapVal));
      return;
    }
    setLoading(true);
    setApiLanguage(locale);
    try {
      const { data } = await api.post("/auth/login", parsed.data);
      saveAuth(data);
      showToast.success(t.toast.loginSuccess);
      router.push(data.is_platform_admin ? "/school-admins" : "/dashboard");
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.toast.loginFailed));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="hidden flex-1 flex-col justify-between bg-gradient-to-br from-blue-600 to-blue-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <GraduationCap size={40} />
          <span className="text-2xl font-bold">{t.common.brandName}</span>
        </div>
        <p className="max-w-md text-lg text-blue-100">{t.auth.loginSubtitle}</p>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={handleLogin} className="card w-full max-w-md p-8">
          <div className="mb-6 flex justify-end">
            <LanguageSwitcher />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">{t.auth.loginTitle}</h1>
          <p className="mb-6 text-slate-500">{t.auth.loginSubtitle}</p>
          <FormField label={t.auth.username} error={errors.username}>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border px-4 py-2.5"
              autoComplete="username"
            />
          </FormField>
          <FormField label={t.auth.password} error={errors.password}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border px-4 py-2.5"
              autoComplete="current-password"
            />
          </FormField>
          <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
            {loading ? t.auth.loggingIn : t.auth.login}
          </button>
          <Link href="/forgot-password" className="mt-4 block text-center text-sm text-blue-600 hover:underline">
            {t.auth.forgotPassword}
          </Link>
        </form>
      </div>
    </div>
  );
}
