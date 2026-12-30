"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

/** Edit and delete controls shown to the student who published the project. */
export function ProjectOwnerActions({
  locale,
  project,
}: {
  locale: Locale;
  project: { id: string; titleAr: string; briefAr: string; linkUrl: string };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    const result = await apiRequest(`/api/projects/${project.id}`, "PATCH", {
      titleAr: String(data.get("titleAr") ?? "").trim(),
      briefAr: String(data.get("briefAr") ?? "").trim(),
      linkUrl: String(data.get("linkUrl") ?? "").trim(),
    });
    setBusy(false);
    if (!result.ok) {
      setError(pick(locale, "تعذر الحفظ.", "Save failed."));
      return;
    }
    setError("");
    setOpen(false);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(pick(locale, "تحذف المشروع نهائيًا؟", "Delete this project for good?"))) return;
    setBusy(true);
    const result = await apiRequest(`/api/projects/${project.id}`, "DELETE");
    setBusy(false);
    if (!result.ok) {
      setError(pick(locale, "تعذر الحذف.", "Delete failed."));
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3 border-t border-white/5 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-silver/35">
          {pick(locale, "مشروعك", "Yours")}
        </span>
        <button type="button" onClick={() => setOpen(!open)} className="btn-ghost btn-sm">
          {open ? pick(locale, "إغلاق", "Close") : pick(locale, "تعديل", "Edit")}
        </button>
        <button type="button" onClick={() => void remove()} disabled={busy} className="btn-danger btn-sm">
          {pick(locale, "حذف", "Delete")}
        </button>
      </div>
      {error ? <p className="mt-2 text-[11px] text-rose-300">{error}</p> : null}
      {open ? (
        <form className="mt-3 space-y-2" onSubmit={save}>
          <input name="titleAr" defaultValue={project.titleAr} maxLength={120} className="input" />
          <textarea name="briefAr" defaultValue={project.briefAr} rows={4} maxLength={1200} className="input" />
          <input name="linkUrl" defaultValue={project.linkUrl} dir="ltr" placeholder="https://" className="input" />
          <button type="submit" disabled={busy} className="btn-primary btn-sm">
            {busy ? "..." : pick(locale, "حفظ", "Save")}
          </button>
        </form>
      ) : null}
    </div>
  );
}
