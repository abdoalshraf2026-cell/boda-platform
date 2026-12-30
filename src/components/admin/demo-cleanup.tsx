"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

export function DemoCleanup({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function remove() {
    const confirmed = window.confirm(
      pick(
        locale,
        "سيتم حذف كل الكورسات الموسومة كعرض تجريبي مع دروسها وفيديوهاتها. هل تريد المتابعة؟",
        "All courses marked as demo will be deleted with their lessons and videos. Continue?"
      )
    );
    if (!confirmed) return;
    setBusy(true);
    const result = await apiRequest<{ deleted: number }>("/api/admin/demo", "DELETE");
    setBusy(false);
    if (result.ok) {
      setMessage(
        pick(locale, `تم حذف ${result.data.deleted ?? 0} كورس تجريبي.`, `Deleted ${result.data.deleted ?? 0} demo course(s).`)
      );
      router.refresh();
    } else {
      setMessage(pick(locale, "تعذر الحذف. حاول مرة أخرى.", "Delete failed. Try again."));
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={remove} disabled={busy} className="btn-danger whitespace-nowrap">
        {busy
          ? pick(locale, "جارٍ الحذف...", "Deleting...")
          : pick(locale, "حذف المحتوى التجريبي", "Delete demo content")}
      </button>
      {message ? <span className="text-[11px] text-amber-100">{message}</span> : null}
    </div>
  );
}
