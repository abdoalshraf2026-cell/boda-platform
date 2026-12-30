"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";
import { MediaPicker } from "@/components/admin/media-picker";

export function PathActions({
  id,
  isVisible,
  locale,
  courses,
  removeCourseId,
  coverKey,
  compact = false,
}: {
  id: string;
  isVisible: boolean;
  locale: Locale;
  courses: { id: string; titleAr: string; titleEn: string }[];
  removeCourseId?: string;
  coverKey?: string | null;
  compact?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [courseId, setCourseId] = useState("");

  async function send(payload: Record<string, unknown>) {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/paths/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.ok) router.refresh();
    } catch {
      /* ignore */
    }
    setBusy(false);
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => void send({ removeCourseId })}
        disabled={busy}
        className="ms-1 text-[10px] text-red-300 hover:text-red-200"
        title={pick(locale, "إزالة من المسار", "Remove from path")}
      >
        ×
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void send({ isVisible: !isVisible })}
        disabled={busy}
        className="btn-ghost btn-sm"
      >
        {isVisible ? pick(locale, "اخفيه", "Hide") : pick(locale, "اظهره", "Make public")}
      </button>
      <MediaPicker
        locale={locale}
        label={pick(locale, "صورة المسار", "Path image")}
        onPick={(url) => void send({ coverKey: url })}
      />
      {coverKey ? (
        <button type="button" onClick={() => void send({ coverKey: "" })} disabled={busy} className="btn-ghost btn-sm">
          {pick(locale, "شيل الصورة", "Remove image")}
        </button>
      ) : null}
      {courses.length ? (
        <>
          <select className="input !w-auto !py-1.5 !text-[11px]" value={courseId} onChange={(event) => setCourseId(event.target.value)}>
            <option value="">{pick(locale, "أضف كورس", "Add a course")}</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {pick(locale, course.titleAr, course.titleEn)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (courseId) void send({ addCourseId: courseId });
            }}
            disabled={busy || !courseId}
            className="btn-ghost btn-sm"
          >
            {pick(locale, "إضافة", "Add")}
          </button>
        </>
      ) : null}
    </div>
  );
}
