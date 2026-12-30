"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

export function MarkAllRead({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
        setBusy(false);
        router.refresh();
      }}
      className="btn-ghost btn-sm"
    >
      {busy ? "..." : pick(locale, "تحديد الكل كمقروء", "Mark all read")}
    </button>
  );
}
