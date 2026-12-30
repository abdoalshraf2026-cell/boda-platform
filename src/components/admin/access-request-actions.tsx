"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

export function AccessRequestActions({
  id,
  status,
  locale,
  compact = false,
}: {
  id: string;
  status: string;
  locale: Locale;
  compact?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "approve" | "reject" | "reopen") {
    setBusy(action);
    setError(null);
    try {
      const response = await fetch(`/api/admin/access-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setError(pick(locale, "تعذر تنفيذ العملية.", "That did not work."));
        setBusy(null);
        return;
      }
      router.refresh();
      setBusy(null);
    } catch {
      setError(pick(locale, "تعذر الاتصال بالخادم.", "Could not reach the server."));
      setBusy(null);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2">
        {status === "PENDING" ? (
          <>
            <button
              type="button"
              onClick={() => act("approve")}
              disabled={Boolean(busy)}
              className="btn-primary btn-sm"
            >
              {busy === "approve"
                ? pick(locale, "جارٍ الفتح...", "Unlocking...")
                : pick(locale, "افتح الكورس", "Unlock course")}
            </button>
            <button
              type="button"
              onClick={() => act("reject")}
              disabled={Boolean(busy)}
              className="btn-ghost btn-sm"
            >
              {pick(locale, "ارفض", "Reject")}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => act("reopen")}
            disabled={Boolean(busy)}
            className="btn-ghost btn-sm"
          >
            {pick(locale, "ارجع لتحت المراجعة", "Move back to waiting")}
          </button>
        )}
      </div>
      {!compact && status === "PENDING" ? (
        <p className="text-[10px] text-silver/35">
          {pick(locale, "الفتح بياخد ثانية، والطالب بيوصله إشعار.", "Unlocking takes a second and the student is notified.")}
        </p>
      ) : null}
      {error ? <p className="text-[11px] text-red-300">{error}</p> : null}
    </div>
  );
}
