"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

export function CourseRowActions({
  courseId,
  courseSlug,
  isPublished,
  locale,
}: {
  courseId: string;
  courseSlug: string;
  isPublished: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"publish" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function togglePublish() {
    setBusy("publish");
    setError(null);
    const result = await apiRequest(`/api/admin/courses/${courseId}`, "PATCH", { isPublished: !isPublished });
    setBusy(null);
    if (!result.ok) {
      setError(pick(locale, "تعذر التغيير", "Failed"));
      return;
    }
    router.refresh();
  }

  async function remove() {
    const confirmed = window.confirm(
      pick(
        locale,
        `حذف كورس "${courseSlug}" مع كل أقسامه ودروسه وفيديوهاته؟ لا يمكن التراجع.`,
        `Delete "${courseSlug}" with all its sections, lessons and videos? This cannot be undone.`
      )
    );
    if (!confirmed) return;
    setBusy("delete");
    setError(null);
    const result = await apiRequest(`/api/admin/courses/${courseId}`, "DELETE");
    setBusy(null);
    if (!result.ok) {
      setError(pick(locale, "تعذر الحذف", "Delete failed"));
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={togglePublish} disabled={busy !== null} className="btn-ghost btn-sm">
        {busy === "publish"
          ? "..."
          : isPublished
            ? pick(locale, "إخفاء", "Unpublish")
            : pick(locale, "نشر", "Publish")}
      </button>
      <button type="button" onClick={remove} disabled={busy !== null} className="btn-danger btn-sm">
        {busy === "delete" ? "..." : pick(locale, "حذف", "Delete")}
      </button>
      {error ? <span className="text-[10px] text-red-300">{error}</span> : null}
    </div>
  );
}
