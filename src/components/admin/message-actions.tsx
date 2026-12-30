"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

export function MessageActions({
  messageId,
  handled,
  locale,
}: {
  messageId: string;
  handled: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function patch() {
    setBusy(true);
    await apiRequest(`/api/admin/messages/${messageId}`, "PATCH", { handled: !handled });
    setBusy(false);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(pick(locale, "حذف الرسالة نهائياً؟", "Delete this message permanently?"))) return;
    setBusy(true);
    await apiRequest(`/api/admin/messages/${messageId}`, "DELETE");
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <button type="button" onClick={patch} disabled={busy} className="btn-ghost btn-sm">
        {handled ? pick(locale, "إرجاع كغير معالجة", "Mark unhandled") : pick(locale, "تم الرد", "Mark handled")}
      </button>
      <button type="button" onClick={remove} disabled={busy} className="btn-danger btn-sm">
        {pick(locale, "حذف", "Delete")}
      </button>
    </div>
  );
}
