"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

export function BuyFlow({
  courseSlug,
  priceLabel,
  wallet,
  telegram,
  locale,
  initialStatus,
  initialReference,
}: {
  courseSlug: string;
  priceLabel: string;
  wallet: string;
  telegram: string;
  locale: Locale;
  initialStatus: string | null;
  initialReference: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(initialStatus);
  const [reference, setReference] = useState(initialReference);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pending = status === "PENDING" && !editing;

  async function copyWallet() {
    try {
      await navigator.clipboard.writeText(wallet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/courses/${courseSlug}/access-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setError(
          pick(
            locale,
            "تعذر إرسال الطلب. حاول مرة أخرى.",
            "Could not send the request. Please try again."
          )
        );
        setBusy(false);
        return;
      }
      if (data.alreadyEnrolled) {
        router.push(`/courses/${courseSlug}`);
        return;
      }
      setStatus("PENDING");
      setEditing(false);
      setBusy(false);
      router.refresh();
    } catch {
      setError(pick(locale, "تعذر الاتصال بالخادم.", "Could not reach the server."));
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <div className="mt-6 space-y-4">
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5">
          <p className="text-base font-semibold text-amber-100">
            {pick(locale, "طلبك وصل ✓ وهو تحت المراجعة", "Your request arrived and is under review")}
          </p>
          <p className="mt-2 text-sm leading-7 text-amber-100/80">
            {pick(
              locale,
              "بنراجع التحويل وبنفتح الكورس بإيدنا. أول ما يتفتح هتلاقي الكورس في صفحتك وتوصلك رسالة في المنصة.",
              "We check the transfer and unlock the course by hand. Once it opens you will find it in your dashboard and get a notification."
            )}
          </p>
          {reference.trim() ? (
            <p className="mt-3 rounded-xl bg-ink-900/40 px-3 py-2 text-xs text-amber-100/80">
              {pick(locale, "البيانات اللي بعتّها", "What you sent")}:{" "}
              <span className="text-white">{reference}</span>
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`https://t.me/${telegram}`} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">
              {pick(locale, "تابع على تيليجرام", "Follow up on Telegram")} @{telegram}
            </a>
            <button type="button" onClick={() => setEditing(true)} className="btn-ghost btn-sm">
              {pick(locale, "تعديل البيانات", "Edit what I sent")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-5">
      <ol className="space-y-3">
        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-electric/15 text-xs font-bold text-electric-400">
              1
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                {pick(locale, `حوّل ${priceLabel} على المحفظة`, `Transfer ${priceLabel} to the wallet`)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-xl border border-white/15 bg-ink-900/60 px-3 py-2 font-mono text-lg tracking-wider text-white" dir="ltr">
                  {wallet}
                </span>
                <button type="button" onClick={copyWallet} className="btn-ghost btn-sm">
                  {copied ? pick(locale, "اتنسخ ✓", "Copied") : pick(locale, "انسخ الرقم", "Copy number")}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-silver/45">
                {pick(locale, "محفظة موبايل على نفس الرقم.", "Mobile wallet on that number.")}
              </p>
            </div>
          </div>
        </li>

        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-electric/15 text-xs font-bold text-electric-400">
              2
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                {pick(locale, "ابعت رقم العملية أو سكرين التحويل على تيليجرام", "Send the transfer reference or a screenshot on Telegram")}
              </p>
              <a
                href={`https://t.me/${telegram}`}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost btn-sm mt-2"
              >
                @{telegram}
              </a>
            </div>
          </div>
        </li>

        <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-electric/15 text-xs font-bold text-electric-400">
              3
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                {pick(locale, "استنى التأكيد", "Wait for confirmation")}
              </p>
              <p className="mt-1 text-xs leading-6 text-silver/55">
                {pick(
                  locale,
                  "بنفتح الكورس بعد ما نتأكد من التحويل. مفيش فتح تلقائي.",
                  "We unlock the course after we confirm the transfer. Nothing opens automatically."
                )}
              </p>
            </div>
          </div>
        </li>
      </ol>

      <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <label className="label" htmlFor="reference">
          {pick(locale, "رقم العملية أو أي تفاصيل تساعدنا", "Transfer reference or any detail that helps us")}
        </label>
        <textarea
          id="reference"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          rows={3}
          className="input"
          placeholder={pick(locale, "مثال: رقم العملية من رسالة المحفظة، أو الرقم اللي حوّلت منه", "For example: the reference from the wallet message, or the number you sent from")}
        />
        <p className="mt-2 text-[11px] leading-5 text-silver/45">
          {pick(
            locale,
            "لو بعتّ سكرين على تيليجرام اكتب هنا \"بعتّ سكرين\" وبس.",
            "If you sent a screenshot on Telegram, just write that here."
          )}
        </p>
        {error ? (
          <div className="mt-3">
            <Alert tone="red">{error}</Alert>
          </div>
        ) : null}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="submit" disabled={busy} className="btn-primary flex-1 py-3">
            {busy
              ? pick(locale, "جارٍ الإرسال...", "Sending...")
              : pick(locale, "بعتّ التحويل — ابعت الطلب", "I transferred — send my request")}
          </button>
          {editing ? (
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost">
              {pick(locale, "إلغاء", "Cancel")}
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
