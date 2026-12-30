"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

export function SettingsForm({
  locale,
  initialLocale,
  notifyOnReply,
  notifyOnNewContent,
  email,
}: {
  locale: Locale;
  initialLocale: string;
  notifyOnReply: boolean;
  notifyOnNewContent: boolean;
  email: string;
}) {
  const router = useRouter();
  const [language, setLanguage] = useState(initialLocale === "en" ? "en" : "ar");
  const [reply, setReply] = useState(notifyOnReply);
  const [content, setContent] = useState(notifyOnNewContent);
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setState(null);

    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: language, notifyOnReply: reply, notifyOnNewContent: content }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.ok) {
      setBusy(false);
      setState({ tone: "red", text: pick(locale, "تعذر حفظ الإعدادات.", "Could not save settings.") });
      return;
    }

    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: language }),
    });
    setBusy(false);
    setState({ tone: "green", text: pick(locale, "تم حفظ الإعدادات.", "Settings saved.") });
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-6">
      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}

      <div className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-base">{pick(locale, "اللغة", "Language")}</h2>
        <div className="flex gap-2">
          {[
            { value: "ar", label: "العربية" },
            { value: "en", label: "English" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setLanguage(option.value)}
              className={
                language === option.value
                  ? "rounded-lg border border-electric/60 bg-electric/15 px-4 py-2 text-sm font-semibold text-white"
                  : "rounded-lg border border-white/10 px-4 py-2 text-sm text-silver/70"
              }
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-silver/40">
          {pick(locale, "اللغة تحفظ في حسابك وتُطبق على الموقع.", "The language is saved on your account and applied across the site.")}
        </p>
      </div>

      <div className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-base">{pick(locale, "الإشعارات", "Notifications")}</h2>
        <label className="flex items-start gap-3 text-sm text-silver/80">
          <input type="checkbox" checked={reply} onChange={(event) => setReply(event.target.checked)} className="mt-1 h-4 w-4 accent-electric" />
          <span>
            {pick(locale, "أرسل لي إشعاراً عند الرد على أسئلتي", "Notify me when someone replies to my posts")}
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm text-silver/80">
          <input type="checkbox" checked={content} onChange={(event) => setContent(event.target.checked)} className="mt-1 h-4 w-4 accent-electric" />
          <span>
            {pick(locale, "أرسل لي إشعاراً عند نشر كورس أو درس أو مشروع جديد", "Notify me about new courses, lessons and projects")}
          </span>
        </label>
      </div>

      <div className="card space-y-2 p-5 sm:p-6">
        <h2 className="text-base">{pick(locale, "الحساب", "Account")}</h2>
        <p className="text-sm text-silver/60">
          {pick(locale, "البريد المسجل", "Registered email")}: <span dir="ltr">{email}</span>
        </p>
        <p className="text-[11px] leading-6 text-silver/40">
          {pick(
            locale,
            "لتغيير كلمة المرور استخدم صفحة الملف الشخصي. لحذف الحساب تواصل مع الفريق العلمي.",
            "Change your password on the profile page. To delete your account, contact the academic team."
          )}
        </p>
      </div>

      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? pick(locale, "جارٍ الحفظ...", "Saving...") : pick(locale, "حفظ الإعدادات", "Save settings")}
      </button>
    </form>
  );
}
