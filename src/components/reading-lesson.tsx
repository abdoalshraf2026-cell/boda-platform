"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

/**
 * A reading lesson: the pages are served one by one through /api/reading, which
 * checks the enrolment on every request, so a copied image URL is useless.
 */
export function ReadingLesson({
  lessonId,
  pages,
  locale,
  completed,
}: {
  lessonId: string;
  pages: string[];
  locale: Locale;
  completed: boolean;
}) {
  const router = useRouter();
  const [done, setDone] = useState(completed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function markDone() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, completed: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setError(pick(locale, "تعذر حفظ التقدم. حاول مرة أخرى.", "Could not save your progress. Please try again."));
        setBusy(false);
        return;
      }
      setDone(true);
      setBusy(false);
      router.refresh();
    } catch {
      setError(pick(locale, "تعذر الاتصال بالخادم.", "Could not reach the server."));
      setBusy(false);
    }
  }

  if (!pages.length) {
    return (
      <Alert tone="amber">
        {pick(locale, "صفحات الدرس مش متاحة دلوقتي.", "This lesson's pages are not available right now.")}
      </Alert>
    );
  }

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white shadow-glow">
        {pages.map((src, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            src={src}
            alt={pick(locale, `صفحة ${index + 1}`, `Page ${index + 1}`)}
            loading={index < 2 ? "eager" : "lazy"}
            decoding="async"
            className="block w-full border-b border-black/5 last:border-0"
          />
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-silver/45">
          {pages.length} {pick(locale, "صفحة", "pages")}
        </p>
        <button
          type="button"
          onClick={markDone}
          disabled={busy || done}
          className={done ? "btn-ghost btn-sm" : "btn-primary px-6 py-3"}
        >
          {done
            ? pick(locale, "تم ✓ خلصت الدرس", "Done ✓ Lesson finished")
            : busy
              ? pick(locale, "جارٍ الحفظ...", "Saving...")
              : pick(locale, "خلصت القراءة", "I finished reading")}
        </button>
      </div>
      {error ? (
        <div className="mt-3">
          <Alert tone="red">{error}</Alert>
        </div>
      ) : null}
    </div>
  );
}
