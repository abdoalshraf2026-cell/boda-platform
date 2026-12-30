"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";
import { assetUrl } from "@/lib/assets";
import { MediaPicker } from "@/components/admin/media-picker";

type Banner = {
  id: string;
  titleAr: string;
  titleEn: string;
  imageKey: string;
  href: string;
  placement: string;
  active: boolean;
  sortOrder: number;
};

const PLACEMENTS = [
  { key: "home", ar: "الصفحة الرئيسية", en: "Home page" },
  { key: "courses", ar: "صفحة الكورسات", en: "Courses page" },
];

export function BannerManager({ initial, locale }: { initial: Banner[]; locale: Locale }) {
  const router = useRouter();
  const [banners, setBanners] = useState<Banner[]>(initial);
  const [draft, setDraft] = useState({ titleAr: "", href: "", placement: "home", imageKey: "" });
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || "failed");
      if (Array.isArray(data.banners)) setBanners(data.banners);
      setState({ tone: "green", text: pick(locale, "تم التحديث.", "Updated.") });
      router.refresh();
      return true;
    } catch {
      setState({ tone: "red", text: pick(locale, "لم يتم التحديث، حاول مرة أخرى.", "Update failed, try again.") });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add() {
    if (!draft.titleAr.trim() && !draft.imageKey) {
      setState({ tone: "red", text: pick(locale, "اكتب عنواناً أو اختر صورة.", "Add a title or an image.") });
      return;
    }
    const ok = await call("/api/admin/banners", "POST", draft);
    if (ok) setDraft({ titleAr: "", href: "", placement: "home", imageKey: "" });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="mb-3 text-sm font-semibold text-white">{pick(locale, "بانر جديد", "New banner")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-silver/60">{pick(locale, "العنوان", "Title")}</span>
            <input value={draft.titleAr} onChange={(event) => setDraft({ ...draft, titleAr: event.target.value })} className="input" placeholder={pick(locale, "مثال: خصم على كورس البرمجة", "e.g. Discount on the programming course")} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-silver/60">{pick(locale, "الرابط (اختياري)", "Link (optional)")}</span>
            <input value={draft.href} onChange={(event) => setDraft({ ...draft, href: event.target.value })} className="input" placeholder="/courses/programming-from-zero" dir="ltr" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-silver/60">{pick(locale, "المكان", "Placement")}</span>
            <select value={draft.placement} onChange={(event) => setDraft({ ...draft, placement: event.target.value })} className="input">
              {PLACEMENTS.map((item) => (
                <option key={item.key} value={item.key}>{pick(locale, item.ar, item.en)}</option>
              ))}
            </select>
          </label>
          <div>
            <span className="mb-1 block text-xs text-silver/60">{pick(locale, "الصورة", "Image")}</span>
            <div className="flex items-center gap-2">
              <MediaPicker locale={locale} onPick={(url) => setDraft({ ...draft, imageKey: url })} label={pick(locale, "من المكتبة", "From the library")} />
              {draft.imageKey ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={assetUrl(draft.imageKey)} alt="" className="h-10 w-20 rounded-lg object-cover ring-1 ring-white/10" />
              ) : null}
            </div>
          </div>
        </div>
        <button type="button" className="btn-primary btn-sm mt-3" onClick={() => void add()} disabled={busy}>
          {pick(locale, "إضافة البانر", "Add banner")}
        </button>
      </div>

      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}

      {banners.length === 0 ? (
        <p className="text-xs text-silver/50">{pick(locale, "لا توجد بانرات. الموقع يعرض بدون إعلانات.", "No banners. The site shows none.")}</p>
      ) : (
        <ul className="space-y-2">
          {banners.map((banner) => (
            <li key={banner.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              {banner.imageKey ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={assetUrl(banner.imageKey)} alt="" className="h-12 w-20 rounded-lg object-cover ring-1 ring-white/10" />
              ) : (
                <div className="h-12 w-20 rounded-lg bg-white/5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{banner.titleAr || banner.titleEn || "—"}</p>
                <p className="truncate text-[11px] text-silver/50">
                  {pick(locale, PLACEMENTS.find((item) => item.key === banner.placement)?.ar ?? banner.placement, PLACEMENTS.find((item) => item.key === banner.placement)?.en ?? banner.placement)}
                  {banner.href ? ` · ${banner.href}` : ""}
                </p>
              </div>
              <button type="button" className="btn-ghost btn-sm" onClick={() => void call(`/api/admin/banners/${banner.id}`, "PATCH", { active: !banner.active })} disabled={busy}>
                {banner.active ? pick(locale, "مخفي", "Hide") : pick(locale, "إظهار", "Show")}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => void call(`/api/admin/banners/${banner.id}`, "PATCH", { move: "up" })} disabled={busy}>↑</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => void call(`/api/admin/banners/${banner.id}`, "PATCH", { move: "down" })} disabled={busy}>↓</button>
              <button type="button" className="btn-ghost btn-sm text-red-300" onClick={() => void call(`/api/admin/banners/${banner.id}`, "DELETE")} disabled={busy}>
                {pick(locale, "حذف", "Delete")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
