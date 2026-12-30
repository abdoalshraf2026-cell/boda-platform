"use client";

import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

export function VerifyBanner({ locale }: { locale: Locale }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "no_sender" | "dismissed">("idle");

  async function send() {
    setState("busy");
    try {
      const response = await fetch("/api/auth/verify/send", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      setState(data.sent ? "sent" : "no_sender");
    } catch {
      setState("no_sender");
    }
  }

  if (state === "dismissed") return null;

  return (
    <div className="border-b border-amber-400/20 bg-amber-500/10">
      <div className="container-boda flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-amber-100">
        <span>
          {state === "sent"
            ? pick(locale, "بعتنا رابط التأكيد على بريدك.", "We sent the confirmation link to your email.")
            : state === "no_sender"
              ? pick(locale, "إرسال البريد مش متظبط لسه على المنصة.", "Email sending is not configured on the platform yet.")
              : pick(locale, "أكد بريدك عشان نضمن وصول إشعاراتك. مش هيقفل أي حاجة.", "Confirm your email so your notifications reach you. Nothing gets locked.")}
        </span>
        <span className="flex items-center gap-2">
          {state !== "sent" && state !== "no_sender" ? (
            <button type="button" onClick={send} disabled={state === "busy"} className="btn-ghost btn-sm !py-1 !text-[11px]">
              {state === "busy" ? pick(locale, "...", "...") : pick(locale, "ابعت رابط التأكيد", "Send the link")}
            </button>
          ) : null}
          <button type="button" onClick={() => setState("dismissed")} className="text-[11px] text-amber-100/60 hover:text-white">
            {pick(locale, "إخفاء", "Hide")}
          </button>
        </span>
      </div>
    </div>
  );
}
