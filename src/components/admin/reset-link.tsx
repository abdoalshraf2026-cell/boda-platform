"use client";

import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

export function ResetLinkButton({ userId, locale }: { userId: string; locale: Locale }) {
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    setUrl(null);
    const response = await fetch("/api/admin/reset-links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !data.ok) {
      setError(pick(locale, "تعذر إنشاء الرابط.", "Could not create the link."));
      return;
    }
    setUrl(data.url);
  }

  return (
    <div className="space-y-1.5">
      <button type="button" onClick={create} disabled={busy} className="btn-ghost btn-sm">
        {busy ? "..." : pick(locale, "رابط إعادة تعيين", "Reset link")}
      </button>
      {url ? (
        <div className="rounded-lg border border-white/10 bg-ink-900 p-2">
          <p className="text-[10px] text-silver/50">
            {pick(locale, "أرسل هذا الرابط للطالب (صالح 24 ساعة):", "Send this link to the student (valid 24h):")}
          </p>
          <input
            readOnly
            value={url}
            dir="ltr"
            className="mt-1 w-full rounded bg-transparent font-mono text-[10px] text-sky outline-none"
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      ) : null}
      {error ? <p className="text-[10px] text-red-300">{error}</p> : null}
    </div>
  );
}
