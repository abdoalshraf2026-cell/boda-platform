"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { apiRequest } from "@/lib/client-api";
import { MediaPicker } from "@/components/admin/media-picker";
import { assetUrl } from "@/lib/assets";
import { pick, type Locale } from "@/lib/i18n";

type Announcement = {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  isPublished: boolean;
  imageKey: string;
  isPinned: boolean;
  publishAt: string | null;
  createdAt: string;
};

export function AnnouncementManager({ items, locale }: { items: Announcement[]; locale: Locale }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [newImage, setNewImage] = useState("");
  const [editImage, setEditImage] = useState<Record<string, string>>({});

  function notify(tone: "green" | "red", text: string) {
    setMessage({ tone, text });
    setTimeout(() => setMessage(null), 4000);
  }

  async function create(formData: FormData) {
    setBusy("create");
    const result = await apiRequest("/api/admin/announcements", "POST", Object.fromEntries(formData));
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر النشر. اكتب عنواناً ونصاً.", "Could not publish. Add a title and body."));
      return;
    }
    notify("green", pick(locale, "تم نشر الإعلان وإرسال إشعار للطلاب.", "Announcement published and students notified."));
    router.refresh();
  }

  async function save(id: string, formData: FormData) {
    setBusy(id);
    const result = await apiRequest(`/api/admin/announcements/${id}`, "PATCH", Object.fromEntries(formData));
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الحفظ.", "Save failed."));
      return;
    }
    notify("green", pick(locale, "تم الحفظ.", "Saved."));
    router.refresh();
  }

  async function togglePin(id: string, isPinned: boolean) {
    setBusy(`p-${id}`);
    await apiRequest(`/api/admin/announcements/${id}`, "PATCH", { isPinned: !isPinned });
    setBusy(null);
    router.refresh();
  }

  async function toggle(id: string, isPublished: boolean) {
    setBusy(`t-${id}`);
    await apiRequest(`/api/admin/announcements/${id}`, "PATCH", { isPublished: !isPublished });
    setBusy(null);
    notify("green", pick(locale, "تم التحديث.", "Updated."));
    router.refresh();
  }

  async function remove(id: string) {
    if (!window.confirm(pick(locale, "حذف الإعلان؟", "Delete this announcement?"))) return;
    setBusy(`d-${id}`);
    await apiRequest(`/api/admin/announcements/${id}`, "DELETE");
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      {items.map((item) => (
        <div key={item.id} className="card p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {item.imageKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={assetUrl(item.imageKey)} alt="" className="h-9 w-14 rounded-md object-cover ring-1 ring-white/10" />
                ) : null}
                <p className="truncate text-sm font-semibold text-white">{pick(locale, item.titleAr, item.titleEn)}</p>
                {item.isPinned ? <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">{pick(locale, "مثبت", "Pinned")}</span> : null}
              </div>
              <p className="mt-1 line-clamp-1 text-[11px] text-silver/45">{pick(locale, item.bodyAr, item.bodyEn)}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setOpen(open === item.id ? null : item.id)} className="btn-ghost btn-sm">
                {open === item.id ? pick(locale, "إغلاق", "Close") : pick(locale, "تحرير", "Edit")}
              </button>
              <button type="button" onClick={() => void togglePin(item.id, item.isPinned)} disabled={busy === `p-${item.id}`} className="btn-ghost btn-sm">
                {item.isPinned ? pick(locale, "إلغاء التثبيت", "Unpin") : pick(locale, "تثبيت", "Pin")}
              </button>
              <button type="button" onClick={() => void toggle(item.id, item.isPublished)} disabled={busy === `t-${item.id}`} className="btn-ghost btn-sm">
                {item.isPublished ? pick(locale, "إخفاء", "Hide") : pick(locale, "نشر", "Publish")}
              </button>
              <button type="button" onClick={() => void remove(item.id)} disabled={busy === `d-${item.id}`} className="btn-danger btn-sm">
                {pick(locale, "حذف", "Delete")}
              </button>
            </div>
          </div>

          {open === item.id ? (
            <form
              className="mt-3 space-y-2 border-t border-white/5 pt-3"
              onSubmit={(event) => {
                event.preventDefault();
                void save(item.id, new FormData(event.currentTarget));
              }}
            >
              <input name="titleAr" defaultValue={item.titleAr} className="input" placeholder={pick(locale, "العنوان (عربي)", "Title (Arabic)")} />
              <input name="titleEn" defaultValue={item.titleEn} className="input" dir="ltr" placeholder="Title (English)" />
              <textarea name="bodyAr" defaultValue={item.bodyAr} rows={3} className="input" placeholder={pick(locale, "النص (عربي)", "Body (Arabic)")} />
              <textarea name="bodyEn" defaultValue={item.bodyEn} rows={3} className="input" dir="ltr" placeholder="Body (English)" />
              <input type="hidden" name="imageKey" value={editImage[item.id] ?? item.imageKey} />
              <div className="flex flex-wrap items-center gap-2">
                <MediaPicker locale={locale} onPick={(url) => setEditImage((current) => ({ ...current, [item.id]: url }))} label={pick(locale, "صورة الخبر", "News image")} />
                {editImage[item.id] ?? item.imageKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={assetUrl(editImage[item.id] ?? item.imageKey)} alt="" className="h-9 w-14 rounded-md object-cover ring-1 ring-white/10" />
                ) : null}
                <button type="button" className="btn-ghost btn-sm" onClick={() => setEditImage((current) => ({ ...current, [item.id]: "" }))}>
                  {pick(locale, "بدون صورة", "No image")}
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs text-silver/70">
                <input type="checkbox" name="isPinned" value="true" defaultChecked={item.isPinned} className="h-4 w-4" />
                {pick(locale, "خبر مهم (يتثبت في الأول)", "Important (pinned first)")}
              </label>
              <label className="block text-xs text-silver/60">
                {pick(locale, "تاريخ النشر", "Publish date")}
                <input
                  type="datetime-local"
                  name="publishAt"
                  defaultValue={(item.publishAt ?? item.createdAt).slice(0, 16)}
                  className="input mt-1"
                  dir="ltr"
                />
              </label>
              <button type="submit" disabled={busy === item.id} className="btn-primary btn-sm">
                {busy === item.id ? "..." : pick(locale, "حفظ", "Save")}
              </button>
            </form>
          ) : null}
        </div>
      ))}

      <form
        className="card space-y-2 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          void create(new FormData(form)).then(() => {
            form.reset();
            setNewImage("");
          });
        }}
      >
        <p className="text-xs font-bold text-silver/70">{pick(locale, "إعلان جديد", "New announcement")}</p>
        <input name="titleAr" className="input" placeholder={pick(locale, "العنوان (عربي)", "Title (Arabic)")} />
        <input name="titleEn" className="input" dir="ltr" placeholder="Title (English)" />
        <textarea name="bodyAr" rows={2} className="input" placeholder={pick(locale, "النص (عربي)", "Body (Arabic)")} />
        <textarea name="bodyEn" rows={2} className="input" dir="ltr" placeholder="Body (English)" />
        <input type="hidden" name="imageKey" value={newImage} />
        <div className="flex flex-wrap items-center gap-2">
          <MediaPicker locale={locale} onPick={setNewImage} label={pick(locale, "صورة الخبر", "News image")} />
          {newImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={assetUrl(newImage)} alt="" className="h-9 w-14 rounded-md object-cover ring-1 ring-white/10" />
          ) : null}
        </div>
        <label className="flex items-center gap-2 text-xs text-silver/70">
          <input type="checkbox" name="isPinned" value="true" className="h-4 w-4" />
          {pick(locale, "خبر مهم (يتثبت في الأول)", "Important (pinned first)")}
        </label>
        <label className="block text-xs text-silver/60">
          {pick(locale, "تاريخ النشر", "Publish date")}
          <input type="datetime-local" name="publishAt" className="input mt-1" dir="ltr" />
        </label>
        <button type="submit" disabled={busy === "create"} className="btn-primary btn-sm">
          {pick(locale, "+ نشر إعلان", "+ Publish announcement")}
        </button>
      </form>
    </div>
  );
}
