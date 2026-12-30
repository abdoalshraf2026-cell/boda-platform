"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";
import { uploadAsset } from "@/lib/client-api";
import { assetUrl } from "@/lib/assets";
import { MediaPicker } from "@/components/admin/media-picker";
import { uploadMediaImage } from "@/lib/client-api";
import { HOME_SECTIONS } from "@/lib/home-sections";

type Content = {
  heroTitleAr: string;
  heroTitleEn: string;
  heroTextAr: string;
  heroTextEn: string;
  primaryCtaAr: string;
  primaryCtaEn: string;
  secondaryCtaAr: string;
  secondaryCtaEn: string;
  heroImageKey: string;
  heroImageAltAr: string;
  heroImageAltEn: string;
  loginImageKey: string;
  coursesImageKey: string;
  projectsImageKey: string;
  dashboardImageKey: string;
  sectionOrder: string;
  hiddenSections: string;
};

export function ContentForm({ initial, locale }: { initial: Content; locale: Locale }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);

  const sectionOrder = useMemo(() => {
    const known = HOME_SECTIONS.map((section) => section.key);
    const parts = (values.sectionOrder || "")
      .split(",")
      .map((part) => part.trim())
      .filter((part) => known.includes(part));
    for (const key of known) if (!parts.includes(key)) parts.push(key);
    return parts;
  }, [values.sectionOrder]);

  const hiddenSections = (values.hiddenSections || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  function toggleSection(key: string) {
    const next = hiddenSections.includes(key)
      ? hiddenSections.filter((item) => item !== key)
      : [...hiddenSections, key];
    set("hiddenSections", next.join(","));
  }

  function moveSection(index: number, direction: -1 | 1) {
    const next = [...sectionOrder];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    set("sectionOrder", next.join(","));
  }
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  function set<K extends keyof Content>(key: K, value: Content[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setState(null);
    const response = await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !result.ok) {
      setState({ tone: "red", text: pick(locale, "تعذر الحفظ.", "Could not save.") });
      return;
    }
    setState({ tone: "green", text: pick(locale, "تم حفظ محتوى الصفحة الرئيسية.", "Home page content saved.") });
    router.refresh();
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    const result = await uploadMediaImage(file, "backgrounds");
    setUploading(false);
    if (!result.ok || !result.url) {
      setState({ tone: "red", text: pick(locale, "تعذر رفع الصورة.", "Image upload failed.") });
      return;
    }
    set("heroImageKey", result.url);
    setState({ tone: "green", text: pick(locale, "تم رفع الصورة، اضغط حفظ.", "Image uploaded, press save.") });
  }

  return (
    <form onSubmit={save} className="space-y-5">
      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">{pick(locale, "عنوان الهيرو (عربي)", "Hero title (Arabic)")}</label>
          <textarea rows={2} className="input" value={values.heroTitleAr} onChange={(event) => set("heroTitleAr", event.target.value)} />
        </div>
        <div>
          <label className="label">{pick(locale, "عنوان الهيرو (إنجليزي)", "Hero title (English)")}</label>
          <textarea rows={2} className="input" dir="ltr" value={values.heroTitleEn} onChange={(event) => set("heroTitleEn", event.target.value)} />
        </div>
        <div>
          <label className="label">{pick(locale, "نص الهيرو (عربي)", "Hero text (Arabic)")}</label>
          <textarea rows={3} className="input" value={values.heroTextAr} onChange={(event) => set("heroTextAr", event.target.value)} />
        </div>
        <div>
          <label className="label">{pick(locale, "نص الهيرو (إنجليزي)", "Hero text (English)")}</label>
          <textarea rows={3} className="input" dir="ltr" value={values.heroTextEn} onChange={(event) => set("heroTextEn", event.target.value)} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">{pick(locale, "زر رئيسي (عربي)", "Primary button (Arabic)")}</label>
          <input className="input" value={values.primaryCtaAr} onChange={(event) => set("primaryCtaAr", event.target.value)} />
        </div>
        <div>
          <label className="label">{pick(locale, "زر رئيسي (إنجليزي)", "Primary button (English)")}</label>
          <input className="input" dir="ltr" value={values.primaryCtaEn} onChange={(event) => set("primaryCtaEn", event.target.value)} />
        </div>
        <div>
          <label className="label">{pick(locale, "زر ثانوي (عربي)", "Secondary button (Arabic)")}</label>
          <input className="input" value={values.secondaryCtaAr} onChange={(event) => set("secondaryCtaAr", event.target.value)} />
        </div>
        <div>
          <label className="label">{pick(locale, "زر ثانوي (إنجليزي)", "Secondary button (English)")}</label>
          <input className="input" dir="ltr" value={values.secondaryCtaEn} onChange={(event) => set("secondaryCtaEn", event.target.value)} />
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="label">{pick(locale, "صورة الهيرو", "Hero image")}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-24 w-40 overflow-hidden rounded-lg border border-white/10 bg-ink-800">
            {values.heroImageKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(values.heroImageKey)} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-silver/35">
                {pick(locale, "لوحة الكود (افتراضي)", "Code panel (default)")}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />
            <div className="flex gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost btn-sm">
                {uploading ? "..." : pick(locale, "رفع صورة", "Upload image")}
              </button>
              <MediaPicker locale={locale} onPick={(url) => set("heroImageKey", url)} />
              {values.heroImageKey ? (
                <button type="button" onClick={() => set("heroImageKey", "")} className="btn-ghost btn-sm">
                  {pick(locale, "إزالة", "Remove")}
                </button>
              ) : null}
            </div>
            <p className="text-[10px] text-silver/40">
              {pick(locale, "اتركها فارغة لعرض لوحة الكود الافتراضية.", "Leave empty to keep the default code panel.")}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="label">{pick(locale, "خلفية صفحة الكورسات", "Courses page background")}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-24 w-40 overflow-hidden rounded-lg border border-white/10 bg-ink-800">
            {values.coursesImageKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(values.coursesImageKey)} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-silver/35">
                {pick(locale, "الشبكة الافتراضية", "Default grid")}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <MediaPicker locale={locale} onPick={(url) => set("coursesImageKey", url)} />
              {values.coursesImageKey ? (
                <button type="button" onClick={() => set("coursesImageKey", "")} className="btn-ghost btn-sm">
                  {pick(locale, "إزالة", "Remove")}
                </button>
              ) : null}
            </div>
            <p className="text-[10px] text-silver/40">{pick(locale, "تظهر خلف عنوان صفحة الكورسات.", "Sits behind the courses page heading.")}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="label">{pick(locale, "صورة صفحة المشاريع", "Projects page image")}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-24 w-40 overflow-hidden rounded-lg border border-white/10 bg-ink-800">
            {values.projectsImageKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(values.projectsImageKey)} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-silver/35">
                {pick(locale, "التدرج الافتراضي", "Default gradient")}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <MediaPicker locale={locale} onPick={(url) => set("projectsImageKey", url)} />
              {values.projectsImageKey ? (
                <button type="button" onClick={() => set("projectsImageKey", "")} className="btn-ghost btn-sm">
                  {pick(locale, "إزالة", "Remove")}
                </button>
              ) : null}
            </div>
            <p className="text-[10px] text-silver/40">{pick(locale, "شريط أعلى صفحة المشاريع.", "The band at the top of the projects page.")}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="label">{pick(locale, "خلفية لوحة الطالب", "Student dashboard background")}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-24 w-40 overflow-hidden rounded-lg border border-white/10 bg-ink-800">
            {values.dashboardImageKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(values.dashboardImageKey)} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-silver/35">
                {pick(locale, "الشبكة الافتراضية", "Default grid")}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <MediaPicker locale={locale} onPick={(url) => set("dashboardImageKey", url)} />
              {values.dashboardImageKey ? (
                <button type="button" onClick={() => set("dashboardImageKey", "")} className="btn-ghost btn-sm">
                  {pick(locale, "إزالة", "Remove")}
                </button>
              ) : null}
            </div>
            <p className="text-[10px] text-silver/40">{pick(locale, "تظهر أعلى لوحة الطالب.", "Sits at the top of the student dashboard.")}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="label">{pick(locale, "خلفية صفحة الدخول", "Login page background")}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-24 w-40 overflow-hidden rounded-lg border border-white/10 bg-ink-800">
            {values.loginImageKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(values.loginImageKey)} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-silver/35">
                {pick(locale, "الشبكة الافتراضية", "Default grid")}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <MediaPicker locale={locale} onPick={(url) => set("loginImageKey", url)} />
              {values.loginImageKey ? (
                <button type="button" onClick={() => set("loginImageKey", "")} className="btn-ghost btn-sm">
                  {pick(locale, "إزالة", "Remove")}
                </button>
              ) : null}
            </div>
            <p className="text-[10px] text-silver/40">
              {pick(locale, "اتركها فارغة للشبكة الزرقاء الافتراضية.", "Leave empty to keep the default blue grid.")}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="label">{pick(locale, "أقسام الصفحة الرئيسية", "Home page sections")}</p>
        <p className="mb-3 text-[10px] leading-5 text-silver/40">
          {pick(
            locale,
            "شيل علامة أي قسم عايز تخفيه، ورتّب الباقي بالسهام. الترتيب بيتطبق على طول بعد الحفظ.",
            "Untick a section to hide it, and use the arrows to reorder. The order applies as soon as you save."
          )}
        </p>
        <ul className="space-y-2">
          {sectionOrder.map((key, index) => {
            const section = HOME_SECTIONS.find((item) => item.key === key);
            if (!section) return null;
            const isHidden = hiddenSections.includes(key);
            return (
              <li
                key={key}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2"
              >
                <label className="flex flex-1 items-center gap-2 text-xs text-silver/80">
                  <input
                    type="checkbox"
                    checked={!isHidden}
                    onChange={() => toggleSection(key)}
                    className="h-4 w-4 accent-[#005BFF]"
                  />
                  {pick(locale, section.ar, section.en)}
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => moveSection(index, -1)}
                    disabled={index === 0}
                    className="btn-ghost btn-sm !px-2 !py-1 !text-[11px] disabled:opacity-30"
                    aria-label={pick(locale, "لأعلى", "Move up")}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(index, 1)}
                    disabled={index === sectionOrder.length - 1}
                    className="btn-ghost btn-sm !px-2 !py-1 !text-[11px] disabled:opacity-30"
                    aria-label={pick(locale, "لأسفل", "Move down")}
                  >
                    ↓
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? pick(locale, "جارٍ الحفظ...", "Saving...") : pick(locale, "حفظ الصفحة الرئيسية", "Save home page")}
      </button>
    </form>
  );
}
