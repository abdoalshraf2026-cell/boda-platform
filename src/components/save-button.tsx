"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function SaveButton({
  courseId,
  lessonId,
  saved,
  locale,
  loggedIn,
  compact = false,
}: {
  courseId?: string;
  lessonId?: string;
  saved: boolean;
  locale: Locale;
  loggedIn: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(saved);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setBusy(true);
    const response = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(courseId ? { courseId } : { lessonId }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (response.ok && data.ok) {
      setIsSaved(Boolean(data.saved));
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={isSaved}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
        isSaved
          ? "border-amber-400/50 bg-amber-400/10 text-amber-200"
          : "border-white/15 bg-white/5 text-silver/75 hover:border-amber-300/40 hover:text-white",
        compact && "px-3 py-2 text-xs"
      )}
    >
      <svg width={compact ? 14 : 16} height={compact ? 14 : 16} viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
        <path d="M12 4.5l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 10.2l5.4-.8z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {isSaved
        ? pick(locale, "محفوظ", "Saved")
        : pick(locale, "حفظ", "Save")}
    </button>
  );
}
