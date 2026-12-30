"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

type Review = {
  id: string;
  rating: number;
  body: string;
  status: string;
  createdAt: string;
  student: string;
  course: string;
};

export function ReviewModeration({ items, locale }: { items: Review[]; locale: Locale }) {
  const router = useRouter();
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function act(id: string, method: "PATCH" | "DELETE", status?: string) {
    setBusy(id);
    try {
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method,
        headers: status ? { "Content-Type": "application/json" } : undefined,
        body: status ? JSON.stringify({ status }) : undefined,
      });
      if (!response.ok) throw new Error("failed");
      setState({ tone: "green", text: pick(locale, "تم التحديث.", "Updated.") });
      router.refresh();
    } catch {
      setState({ tone: "red", text: pick(locale, "لم يتم التحديث.", "Update failed.") });
    }
    setBusy(null);
  }

  if (!items.length) {
    return <p className="text-xs text-silver/50">{pick(locale, "لا توجد تقييمات.", "No reviews yet.")}</p>;
  }

  return (
    <div className="space-y-3">
      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}
      {items.map((review) => (
        <div key={review.id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">
                {review.student} · <span className="text-amber-300">{"★".repeat(review.rating)}</span>
              </p>
              <p className="text-[11px] text-silver/45">
                {review.course} · {new Date(review.createdAt).toLocaleDateString("ar-EG")} ·{" "}
                <span className={review.status === "APPROVED" ? "text-emerald-300" : review.status === "HIDDEN" ? "text-red-300" : "text-amber-200"}>
                  {review.status === "APPROVED" ? pick(locale, "منشور", "approved") : review.status === "HIDDEN" ? pick(locale, "مخفي", "hidden") : pick(locale, "قيد المراجعة", "pending")}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="btn-primary btn-sm" disabled={busy === review.id} onClick={() => void act(review.id, "PATCH", "APPROVED")}>
                {pick(locale, "نشر", "Approve")}
              </button>
              <button type="button" className="btn-ghost btn-sm" disabled={busy === review.id} onClick={() => void act(review.id, "PATCH", "HIDDEN")}>
                {pick(locale, "إخفاء", "Hide")}
              </button>
              <button type="button" className="btn-danger btn-sm" disabled={busy === review.id} onClick={() => void act(review.id, "DELETE")}>
                {pick(locale, "حذف", "Delete")}
              </button>
            </div>
          </div>
          {review.body ? <p className="mt-2 whitespace-pre-line text-sm leading-7 text-silver/70">{review.body}</p> : null}
        </div>
      ))}
    </div>
  );
}
