"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

export function ResetForm({ token, locale }: { token: string; locale: Locale }) {
  const router = useRouter();
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setState(null);
    const response = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        password: String(data.get("password") ?? ""),
        confirm: String(data.get("confirm") ?? ""),
      }),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !result.ok) {
      const messages: Record<string, string> = {
        invalid_token: pick(locale, "الرابط غير صالح أو منتهي. اطلب رابطاً جديداً من المسؤول.", "This link is invalid or expired. Ask the admin for a new one."),
        password_weak: pick(locale, "كلمة المرور قصيرة (8 أحرف على الأقل).", "Password is too short (8 characters)."),
        password_mismatch: pick(locale, "كلمتا المرور غير متطابقتين.", "Passwords do not match."),
      };
      setState({ tone: "red", text: messages[result.error ?? ""] ?? pick(locale, "تعذر التغيير.", "Could not reset the password.") });
      return;
    }
    setState({ tone: "green", text: pick(locale, "تم تعيين كلمة المرور. جارٍ تحويلك لتسجيل الدخول...", "Password set. Taking you to log in...") });
    setTimeout(() => {
      router.push("/login");
      router.refresh();
    }, 1200);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}
      <div>
        <label className="label" htmlFor="password">{pick(locale, "كلمة المرور الجديدة", "New password")}</label>
        <input id="password" name="password" type="password" dir="ltr" className="input" required minLength={8} autoComplete="new-password" />
      </div>
      <div>
        <label className="label" htmlFor="confirm">{pick(locale, "تأكيد كلمة المرور", "Confirm password")}</label>
        <input id="confirm" name="confirm" type="password" dir="ltr" className="input" required minLength={8} autoComplete="new-password" />
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? pick(locale, "جارٍ الحفظ...", "Saving...") : pick(locale, "تعيين كلمة المرور", "Set password")}
      </button>
    </form>
  );
}
