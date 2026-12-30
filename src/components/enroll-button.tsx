"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

export function EnrollButton({
  courseId,
  courseSlug,
  locale,
  enrolled,
  loggedIn,
  label,
}: {
  courseId: string;
  courseSlug: string;
  locale: Locale;
  enrolled: boolean;
  loggedIn: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enroll() {
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(`/courses/${courseSlug}`)}`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 402 || data.error === "payment_required") {
        router.push(data.buyPath || `/courses/${courseSlug}/buy`);
        return;
      }
      if (!response.ok || !data.ok) {
        setError(
          pick(
            locale,
            "تعذر تسجيل الاشتراك في الكورس. حاول مرة أخرى.",
            "Could not enrol in this course. Please try again."
          )
        );
        setBusy(false);
        return;
      }
      router.push(data.redirect || `/courses/${courseSlug}`);
      router.refresh();
    } catch {
      setError(pick(locale, "تعذر الاتصال بالخادم.", "Could not reach the server."));
      setBusy(false);
    }
  }

  return (
    <div className="w-full">
      <button type="button" onClick={enroll} disabled={busy} className="btn-primary w-full px-7 py-3.5 text-base">
        {busy
          ? pick(locale, "جارٍ الفتح...", "Opening...")
          : label ??
            (enrolled
              ? pick(locale, "متابعة التعلم", "Continue learning")
              : pick(locale, "ابدأ الكورس", "Start course"))}
      </button>
      {error ? (
        <div className="mt-3">
          <Alert tone="red">{error}</Alert>
        </div>
      ) : null}
    </div>
  );
}
