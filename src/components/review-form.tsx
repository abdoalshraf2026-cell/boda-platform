"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Existing = { rating: number; body: string; status: string } | null;

export function ReviewForm({
  courseSlug,
  locale,
  existing,
  loggedIn,
  completed,
}: {
  courseSlug: string;
  locale: Locale;
  existing: Existing;
  loggedIn: boolean;
  completed: boolean;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [text, setText] = useState(existing?.body ?? "");
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(existing?.status ?? null);

  if (!loggedIn) {
    return (
      <p className="text-sm text-silver/55">
        {pick(locale, "سجّل دخولك عشان تقيّم الكورس بعد ما تخلصه.", "Sign in to rate the course once you finish it.")}
      </p>
    );
  }

  async function submit() {
    if (!rating) {
      setState({ tone: "red", text: pick(locale, "اختار عدد النجوم الأول.", "Pick a star rating first.") });
      return;
    }
    setBusy(true);
    setState(null);
    try {
      const response = await fetch(`/api/courses/${courseSlug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, body: text }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || "failed");
      setStatus("PENDING");
      setState({ tone: "green", text: pick(locale, "وصلنا تقييمك، وينشر بعد مراجعة الإدارة.", "Thanks, your review is waiting for approval.") });
      router.refresh();
    } catch {
      setState({ tone: "red", text: pick(locale, "لم يوصل التقييم، حاول تاني.", "Could not send the review, try again.") });
    }
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      {!completed ? (
        <p className="text-xs text-silver/45">
          {pick(locale, "الأفضل تقيّم بعد ما تخلص الكورس، بس تقدر تكتب رأيك دلوقتي.", "Best to rate after you finish, but you can write it now.")}
        </p>
      ) : null}
      <div className="flex items-center gap-1" role="radiogroup" aria-label={pick(locale, "التقييم", "Rating")}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            aria-label={`${star}`}
            aria-checked={rating === star}
            role="radio"
            className={cn("text-2xl leading-none transition", star <= rating ? "text-amber-300" : "text-silver/25 hover:text-amber-200/70")}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={3}
        maxLength={1200}
        className="input"
        placeholder={pick(locale, "اكتب رأيك في الكورس (اختياري)", "Write your review (optional)")}
      />
      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}
      {status === "PENDING" ? (
        <p className="text-xs text-amber-200/80">{pick(locale, "تقييمك قيد المراجعة.", "Your review is under review.")}</p>
      ) : status === "APPROVED" ? (
        <p className="text-xs text-emerald-300">{pick(locale, "تقييمك منشور.", "Your review is published.")}</p>
      ) : null}
      <button type="button" onClick={() => void submit()} disabled={busy} className="btn-primary btn-sm">
        {busy ? pick(locale, "جارٍ الإرسال...", "Sending...") : status ? pick(locale, "حدّث التقييم", "Update review") : pick(locale, "ابعت التقييم", "Send review")}
      </button>
      <p className="text-[11px] text-silver/40">
        {pick(locale, "ينشر باسمك الأول واسم الكورس فقط.", "Published with your first name and the course name only.")}
      </p>
    </div>
  );
}
