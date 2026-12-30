"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";
import { uploadAvatarAsset, uploadMode } from "@/lib/client-api";
import { assetUrl } from "@/lib/assets";

type Values = {
  name: string;
  email: string;
  headline: string;
  bio: string;
  phone: string;
  telegram: string;
  country: string;
  avatarKey: string | null;
};

export function ProfileForm({ initial, locale }: { initial: Values; locale: Locale }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [passwordState, setPasswordState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setState(null);
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !result.ok) {
      setState({
        tone: "red",
        text:
          result.error === "name_invalid"
            ? pick(locale, "الاسم قصير جداً.", "Name is too short.")
            : pick(locale, "تعذر الحفظ.", "Could not save."),
      });
      return;
    }
    setState({ tone: "green", text: pick(locale, "تم حفظ بياناتك.", "Profile saved.") });
    router.refresh();
  }

  async function uploadAvatar(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setState(null);
    const mode = await uploadMode();
    const result = await uploadAvatarAsset(file, () => null);
    setUploading(false);
    if (!result.ok || !result.key) {
      setState({ tone: "red", text: pick(locale, "تعذر رفع الصورة (حتى 6 ميجابايت).", "Could not upload the image (max 6 MB).") });
      return;
    }
    set("avatarKey", result.key);
    if (mode === "blob") {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, avatarKey: result.key }),
      });
    }
    setState({ tone: "green", text: pick(locale, "تم تحديث الصورة.", "Photo updated.") });
    router.refresh();
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPasswordBusy(true);
    setPasswordState(null);
    const response = await fetch("/api/profile/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        current: String(data.get("current") ?? ""),
        password: String(data.get("password") ?? ""),
        confirm: String(data.get("confirm") ?? ""),
      }),
    });
    const result = await response.json().catch(() => ({}));
    setPasswordBusy(false);
    if (!response.ok || !result.ok) {
      const messages: Record<string, string> = {
        current_wrong: pick(locale, "كلمة المرور الحالية غير صحيحة.", "Current password is wrong."),
        password_weak: pick(locale, "كلمة المرور الجديدة قصيرة (8 أحرف على الأقل).", "New password is too short (8 characters)."),
        password_mismatch: pick(locale, "كلمتا المرور غير متطابقتين.", "Passwords do not match."),
      };
      setPasswordState({ tone: "red", text: messages[result.error ?? ""] ?? pick(locale, "تعذر التغيير.", "Could not change it.") });
      return;
    }
    form.reset();
    setPasswordState({ tone: "green", text: pick(locale, "تم تغيير كلمة المرور.", "Password changed.") });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="card space-y-4 p-5 sm:p-6">
        {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}

        <div className="flex flex-wrap items-center gap-4">
          <div className="h-20 w-20 overflow-hidden rounded-full border border-white/15 bg-ink-800">
            {values.avatarKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(values.avatarKey)} alt={values.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center font-display text-2xl font-bold text-electric-400">
                {values.name.slice(0, 1)}
              </div>
            )}
          </div>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void uploadAvatar(event.target.files?.[0])}
            />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost btn-sm">
              {uploading ? pick(locale, "جارٍ الرفع...", "Uploading...") : pick(locale, "تغيير الصورة", "Change photo")}
            </button>
            <p className="mt-1 text-[10px] text-silver/40">{pick(locale, "JPG أو PNG حتى 6 ميجابايت.", "JPG or PNG up to 6 MB.")}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">{pick(locale, "الاسم", "Name")}</label>
            <input id="name" className="input" value={values.name} onChange={(event) => set("name", event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="email">{pick(locale, "البريد (لا يتغير)", "Email (fixed)")}</label>
            <input id="email" className="input opacity-60" value={values.email} readOnly dir="ltr" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="headline">{pick(locale, "مسمى مختصر", "Headline")}</label>
          <input id="headline" className="input" value={values.headline} onChange={(event) => set("headline", event.target.value)} placeholder={pick(locale, "مثال: طالب برمجة", "e.g. Programming student")} />
        </div>

        <div>
          <label className="label" htmlFor="bio">{pick(locale, "نبذة", "Bio")}</label>
          <textarea id="bio" rows={3} className="input" value={values.bio} onChange={(event) => set("bio", event.target.value)} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="phone">{pick(locale, "الهاتف", "Phone")}</label>
            <input id="phone" className="input" dir="ltr" value={values.phone} onChange={(event) => set("phone", event.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="telegram">{pick(locale, "تيليجرام", "Telegram")}</label>
            <input id="telegram" className="input" dir="ltr" value={values.telegram} onChange={(event) => set("telegram", event.target.value)} placeholder="@username" />
          </div>
          <div>
            <label className="label" htmlFor="country">{pick(locale, "البلد", "Country")}</label>
            <input id="country" className="input" value={values.country} onChange={(event) => set("country", event.target.value)} />
          </div>
        </div>

        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? pick(locale, "جارٍ الحفظ...", "Saving...") : pick(locale, "حفظ البيانات", "Save profile")}
        </button>
      </form>

      <form onSubmit={changePassword} className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-base">{pick(locale, "تغيير كلمة المرور", "Change password")}</h2>
        {passwordState ? <Alert tone={passwordState.tone}>{passwordState.text}</Alert> : null}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="current">{pick(locale, "كلمة المرور الحالية", "Current password")}</label>
            <input id="current" name="current" type="password" dir="ltr" className="input" required autoComplete="current-password" />
          </div>
          <div>
            <label className="label" htmlFor="new">{pick(locale, "كلمة المرور الجديدة", "New password")}</label>
            <input id="new" name="password" type="password" dir="ltr" className="input" required minLength={8} autoComplete="new-password" />
          </div>
          <div>
            <label className="label" htmlFor="confirm">{pick(locale, "تأكيد الجديدة", "Confirm new")}</label>
            <input id="confirm" name="confirm" type="password" dir="ltr" className="input" required minLength={8} autoComplete="new-password" />
          </div>
        </div>
        <button type="submit" disabled={passwordBusy} className="btn-ghost">
          {passwordBusy ? "..." : pick(locale, "تغيير كلمة المرور", "Change password")}
        </button>
      </form>
    </div>
  );
}
