"use client";

import { useRef, useState } from "react";
import { Alert, EmptyState } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";
import { formatBytes } from "@/lib/client-api";

type MediaItem = {
  id: string;
  name: string;
  folder: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
};

const FOLDERS = ["covers", "backgrounds", "news", "projects", "general"] as const;

export function MediaLibrary({ locale, initialItems }: { locale: Locale; initialItems: MediaItem[] }) {
  const [items, setItems] = useState<MediaItem[]>(initialItems);
  const [folder, setFolder] = useState<string>("general");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  /** Shrinks the picture in the browser before it is sent, so the library stays small. */
  async function compress(file: File): Promise<File> {
    if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
    try {
      const bitmap = await createImageBitmap(file);
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
      if (scale === 1 && file.size < 400 * 1024) {
        bitmap.close();
        return file;
      }
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        return file;
      }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), "image/jpeg", 0.82)
      );
      if (!blob || blob.size >= file.size) return file;
      const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
      return new File([blob], name, { type: "image/jpeg" });
    } catch {
      return file;
    }
  }

  async function upload(raw: File | undefined) {
    if (!raw) return;
    setBusy(true);
    setMessage(null);
    try {
      const file = await compress(raw);
      const form = new FormData();
      form.append("file", file);
      form.append("folder", folder);
      const response = await fetch("/api/admin/media", { method: "POST", body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setMessage({
          tone: "red",
          text:
            data.error === "too_large"
              ? pick(locale, "الصورة أكبر من 3 ميجابايت. صغّرها وحاول تاني.", "That image is larger than 3 MB. Shrink it and try again.")
              : data.error === "bad_type"
                ? pick(locale, "الملف مش صورة مدعومة (JPG أو PNG أو WebP).", "That file is not a supported image (JPG, PNG or WebP).")
                : pick(locale, "تعذر رفع الصورة. حاول تاني.", "Could not upload the image. Try again."),
        });
        setBusy(false);
        return;
      }
      setItems((current) => [
        { ...data.item, url: data.item.url ?? `/api/media-file/${data.item.id}` } as MediaItem,
        ...current,
      ]);
      setMessage({ tone: "green", text: pick(locale, "الصورة اترفعت.", "Image uploaded.") });
      if (inputRef.current) inputRef.current.value = "";
    } catch {
      setMessage({ tone: "red", text: pick(locale, "تعذر الاتصال بالخادم.", "Could not reach the server.") });
    }
    setBusy(false);
  }

  async function remove(id: string) {
    if (!window.confirm(pick(locale, "حذف الصورة نهائياً؟", "Delete this image permanently?"))) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/media/${id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setMessage({
          tone: "red",
          text:
            data.error === "in_use"
              ? pick(locale, "الصورة مستخدمة في كورس أو صفحة. غيّرها الأول.", "This image is in use on a course or page. Replace it first.")
              : pick(locale, "تعذر الحذف.", "Could not delete it."),
        });
        setBusy(false);
        return;
      }
      setItems((current) => current.filter((item) => item.id !== id));
    } catch {
      setMessage({ tone: "red", text: pick(locale, "تعذر الاتصال بالخادم.", "Could not reach the server.") });
    }
    setBusy(false);
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="label" htmlFor="media-file">
            {pick(locale, "صورة جديدة", "New image")}
          </label>
          <input
            id="media-file"
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            onChange={(event) => upload(event.target.files?.[0])}
            disabled={busy}
            className="input file:me-3 file:rounded-lg file:border-0 file:bg-electric/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
          />
        </div>
        <div className="sm:w-44">
          <label className="label" htmlFor="media-folder">
            {pick(locale, "المجلد", "Folder")}
          </label>
          <select id="media-folder" className="input" value={folder} onChange={(event) => setFolder(event.target.value)}>
            {FOLDERS.map((name) => (
              <option key={name} value={name}>
                {name === "covers"
                  ? pick(locale, "أغلفة كورسات", "Course covers")
                  : name === "backgrounds"
                    ? pick(locale, "خلفيات", "Backgrounds")
                    : name === "news"
                      ? pick(locale, "أخبار", "News")
                      : name === "projects"
                        ? pick(locale, "مشاريع", "Projects")
                        : pick(locale, "عام", "General")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      {items.length === 0 ? (
        <EmptyState
          title={pick(locale, "المكتبة فاضية", "The library is empty")}
          text={pick(locale, "ارفع أول صورة وهتلاقيها هنا.", "Upload the first image and it will show up here.")}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt={item.name} className="aspect-square w-full bg-ink-900 object-contain" loading="lazy" />
              <div className="space-y-1 p-2.5">
                <p className="truncate text-[11px] text-white" title={item.name}>
                  {item.name}
                </p>
                <p className="text-[10px] text-silver/40">
                  {item.folder} · {formatBytes(item.sizeBytes)}
                </p>
                <div className="flex gap-1.5 pt-1">
                  <button type="button" onClick={() => copy(item.url)} className="btn-ghost btn-sm flex-1 !px-2 !py-1 !text-[10px]">
                    {copied === item.url ? pick(locale, "اتنسخ ✓", "Copied") : pick(locale, "انسخ المسار", "Copy path")}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    disabled={busy}
                    className="btn-ghost btn-sm !px-2 !py-1 !text-[10px] text-red-300"
                  >
                    {pick(locale, "حذف", "Delete")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
