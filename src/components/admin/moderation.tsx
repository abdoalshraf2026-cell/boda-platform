"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

export function PostModeration({
  postId,
  status,
  pinned,
  locale,
}: {
  postId: string;
  status: string;
  pinned: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const result = await apiRequest(`/api/admin/posts/${postId}`, "PATCH", body);
    setBusy(false);
    if (!result.ok) {
      setError(pick(locale, "تعذر التحديث.", "Update failed."));
      return;
    }
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(pick(locale, "حذف المنشور وكل ردوده؟", "Delete this post and all its replies?"))) return;
    setBusy(true);
    const result = await apiRequest(`/api/admin/posts/${postId}`, "DELETE");
    setBusy(false);
    if (!result.ok) {
      setError(pick(locale, "تعذر الحذف.", "Delete failed."));
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => void patch({ status: status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED" })}
        disabled={busy}
        className="btn-ghost btn-sm"
      >
        {status === "PUBLISHED" ? pick(locale, "إخفاء", "Hide") : pick(locale, "إظهار", "Show")}
      </button>
      <button type="button" onClick={() => void patch({ pinned: !pinned })} disabled={busy} className="btn-ghost btn-sm">
        {pinned ? pick(locale, "إلغاء التثبيت", "Unpin") : pick(locale, "تثبيت", "Pin")}
      </button>
      <button type="button" onClick={remove} disabled={busy} className="btn-danger btn-sm">
        {pick(locale, "حذف", "Delete")}
      </button>
      {error ? <span className="text-[10px] text-red-300">{error}</span> : null}
    </div>
  );
}

export function ResolveReport({ reportId, locale }: { reportId: string; locale: Locale }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await apiRequest(`/api/admin/reports/${reportId}`, "PATCH");
        setBusy(false);
        router.refresh();
      }}
      className="btn-ghost btn-sm"
    >
      {busy ? "..." : pick(locale, "تم المعالجة", "Resolve")}
    </button>
  );
}
