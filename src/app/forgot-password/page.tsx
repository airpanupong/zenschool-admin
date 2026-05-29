"use client";

import { useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import FormField from "@/components/FormField";
import { useI18n } from "@/lib/i18n";
import { getApiErrorMessage } from "@/lib/validation";
import { showToast } from "@/lib/toast";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"email" | "reset">("email");

  const sendOtp = async () => {
    try {
      await api.post("/auth/forgot-password", { email });
      showToast.success(t.toast.otpSent);
      setStep("reset");
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  const resetPassword = async () => {
    try {
      await api.post("/auth/reset-password", { email, otp, new_password: newPassword });
      showToast.success(t.toast.passwordReset);
    } catch (err) {
      showToast.error(getApiErrorMessage(err, t.common.error));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 flex justify-end">
          <LanguageSwitcher />
        </div>
        <h1 className="mb-6 text-xl font-bold text-slate-800">{t.auth.forgotTitle}</h1>
        {step === "email" ? (
          <>
            <FormField label={t.auth.email}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border px-4 py-2.5"
              />
            </FormField>
            <button type="button" onClick={sendOtp} className="btn-primary w-full">
              {t.auth.sendOtp}
            </button>
          </>
        ) : (
          <>
            <FormField label={t.auth.otp}>
              <input value={otp} onChange={(e) => setOtp(e.target.value)} className="w-full rounded-lg border px-4 py-2.5 mb-3" />
            </FormField>
            <FormField label={t.auth.newPasswordPlaceholder}>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-lg border px-4 py-2.5" />
            </FormField>
            <button type="button" onClick={resetPassword} className="btn-primary mt-4 w-full">
              {t.auth.changePassword}
            </button>
          </>
        )}
        <Link href="/login" className="mt-6 block text-center text-sm text-blue-600 hover:underline">
          {t.auth.backToLogin}
        </Link>
      </div>
    </div>
  );
}
