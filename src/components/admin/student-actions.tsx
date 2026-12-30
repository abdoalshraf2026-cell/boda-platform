"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

export function StudentActions({
  userId,
  role,
  status,
  isSelf,
  locale,
}: {
  userId: string;
  role: string;
  status: string;
  isSelf: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(patch: { status?: string; role?: string }) {
    setBusy(true);
    setError(null);
    const result = await apiRequest(`/api/admin/users/${userId}`, "PATCH", patch);
    setBusy(false);
    if (!result.ok) {
      setError(
        result.error === "cannot_lock_self"
          ? pick(locale, "لا يمكنك إيقاف حسابك.", "You cannot disable your own account.")
          : pick(locale, "تعذر التحديث.", "Update failed.")
      );
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => void update({ status: status === "ACTIVE" ? "DISABLED" : "ACTIVE" })}
        disabled={busy}
        className={status === "ACTIVE" ? "btn-danger btn-sm" : "btn-ghost btn-sm"}
      >
        {status === "ACTIVE" ? pick(locale, "إيقاف", "Disable") : pick(locale, "تفعيل", "Enable")}
      </button>
      <button
        type="button"
        onClick={() => void update({ role: role === "ADMIN" ? "STUDENT" : "ADMIN" })}
        disabled={busy}
        className="btn-ghost btn-sm"
      >
        {role === "ADMIN" ? pick(locale, "طالب", "Make student") : pick(locale, "مسؤول", "Make admin")}
      </button>
      {error ? <span className="text-[10px] text-red-300">{error}</span> : null}
    </div>
  );
}
