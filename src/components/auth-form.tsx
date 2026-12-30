"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

const ERRORS: Record<string, { ar: string; en: string }> = {
  invalid_request: { ar: "طلب غير صالح.", en: "Invalid request." },
  name_invalid: { ar: "اكتب الاسم الكامل (حرفان على الأقل).", en: "Enter your full name (at least 2 characters)." },
  email_invalid: { ar: "اكتب بريداً إلكترونياً صحيحاً.", en: "Enter a valid email address." },
  password_weak: { ar: "كلمة المرور يجب أن تكون 8 أحرف على الأقل.", en: "Password must be at least 8 characters." },
  password_mismatch: { ar: "كلمتا المرور غير متطابقتين.", en: "Passwords do not match." },
  email_taken: { ar: "هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.", en: "This email is already registered. Try logging in." },
  invalid_credentials: { ar: "البريد أو كلمة المرور غير صحيحة.", en: "Email or password is incorrect." },
  account_disabled: { ar: "هذا الحساب موقوف. تواصل مع الدعم.", en: "This account is disabled. Contact support." },
  too_many_attempts: { ar: "محاولات كثيرة. انتظر 10 دقائق.", en: "Too many attempts. Wait 10 minutes." },
  missing_fields: { ar: "أكمل البريد وكلمة المرور.", en: "Fill in email and password." },
  server: { ar: "حدث خطأ في الخادم. حاول مرة أخرى.", en: "Server error. Please try again." },
};

export function AuthForm({
  mode,
  locale,
  next,
}: {
  mode: "login" | "signup";
  locale: Locale;
  next: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const body: Record<string, string> = {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    };
    if (mode === "signup") {
      body.name = String(form.get("name") ?? "");
      body.confirm = String(form.get("confirm") ?? "");
    } else {
      body.next = next;
    }

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        const key = typeof data.error === "string" ? data.error : "server";
        const message = ERRORS[key] ?? ERRORS.server;
        setError(pick(locale, message.ar, message.en));
        setBusy(false);
        return;
      }
      router.push(data.redirect || (mode === "signup" ? "/dashboard" : next));
      router.refresh();
    } catch {
      setError(pick(locale, ERRORS.server.ar, ERRORS.server.en));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <Alert tone="red">{error}</Alert> : null}

      {mode === "signup" ? (
        <div>
          <label className="label" htmlFor="name">
            {pick(locale, "الاسم الكامل", "Full name")}
          </label>
          <input
            id="name"
            name="name"
            className="input"
            autoComplete="name"
            required
            minLength={2}
            placeholder={pick(locale, "مثال: عبدالرحمن الشريف", "e.g. Abdelrahman Elsherif")}
          />
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="email">
          {pick(locale, "البريد الإلكتروني", "Email")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          className="input"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          {pick(locale, "كلمة المرور", "Password")}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          dir="ltr"
          className="input"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          minLength={mode === "signup" ? 8 : undefined}
          placeholder="••••••••"
        />
        {mode === "signup" ? (
          <p className="mt-1 text-[11px] text-silver/45">
            {pick(locale, "8 أحرف على الأقل.", "At least 8 characters.")}
          </p>
        ) : null}
      </div>

      {mode === "signup" ? (
        <div>
          <label className="label" htmlFor="confirm">
            {pick(locale, "تأكيد كلمة المرور", "Confirm password")}
          </label>
          <input
            id="confirm"
            name="confirm"
            type="password"
            dir="ltr"
            className="input"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="••••••••"
          />
        </div>
      ) : null}

      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy
          ? pick(locale, "جارٍ التنفيذ...", "Working...")
          : mode === "signup"
            ? pick(locale, "إنشاء الحساب", "Create account")
            : pick(locale, "تسجيل الدخول", "Log in")}
      </button>

      <p className="text-center text-sm text-silver/55">
        {mode === "signup" ? (
          <>
            {pick(locale, "لديك حساب بالفعل؟", "Already have an account?")}{" "}
            <Link href="/login" className="font-semibold text-electric-400 hover:text-white">
              {pick(locale, "تسجيل الدخول", "Log in")}
            </Link>
          </>
        ) : (
          <>
            {pick(locale, "ليس لديك حساب؟", "No account yet?")}{" "}
            <Link href="/signup" className="font-semibold text-electric-400 hover:text-white">
              {pick(locale, "أنشئ حساباً", "Create one")}
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
