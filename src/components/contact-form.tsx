"use client";

import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

export function ContactForm({ locale }: { locale: Locale }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setState("busy");
    setError(null);
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        subject: String(data.get("subject") ?? ""),
        body: String(data.get("body") ?? ""),
        website: String(data.get("website") ?? ""),
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) {
      const messages: Record<string, string> = {
        name_invalid: pick(locale, "اكتب اسمك (حرفان على الأقل).", "Enter your name (at least 2 characters)."),
        email_invalid: pick(locale, "اكتب بريداً إلكترونياً صحيحاً.", "Enter a valid email address."),
        subject_invalid: pick(locale, "اكتب موضوعاً واضحاً.", "Enter a clear subject."),
        body_short: pick(locale, "اكتب تفاصيل الرسالة (10 أحرف على الأقل).", "Add more detail (at least 10 characters)."),
        rate_limited: pick(locale, "أرسلت رسائل كثيرة. حاول بعد قليل.", "Too many messages. Try again shortly."),
      };
      setError(messages[result.error ?? ""] ?? pick(locale, "تعذر إرسال الرسالة.", "Could not send the message."));
      setState("error");
      return;
    }
    form.reset();
    setState("sent");
  }

  if (state === "sent") {
    return (
      <Alert tone="green">
        {pick(
          locale,
          "تم إرسال رسالتك ووصلت لفريق BODA. سنرد على البريد الذي كتبته.",
          "Your message reached the BODA team. We will reply to the email you gave."
        )}
      </Alert>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert tone="red">{error}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">
            {pick(locale, "الاسم", "Name")}
          </label>
          <input id="name" name="name" className="input" required minLength={2} />
        </div>
        <div>
          <label className="label" htmlFor="email">
            {pick(locale, "البريد الإلكتروني", "Email")}
          </label>
          <input id="email" name="email" type="email" dir="ltr" className="input" required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="subject">
          {pick(locale, "الموضوع", "Subject")}
        </label>
        <input id="subject" name="subject" className="input" required minLength={3} />
      </div>
      <div>
        <label className="label" htmlFor="body">
          {pick(locale, "التفاصيل", "Details")}
        </label>
        <textarea id="body" name="body" rows={6} className="input leading-7" required minLength={10} />
      </div>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" disabled={state === "busy"} className="btn-primary">
        {state === "busy" ? pick(locale, "جارٍ الإرسال...", "Sending...") : pick(locale, "إرسال الرسالة", "Send message")}
      </button>
    </form>
  );
}
