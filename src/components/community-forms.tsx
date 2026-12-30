"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

export function PostForm({ locale, loggedIn }: { locale: Locale; loggedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loggedIn) {
    return (
      <Alert tone="blue">
        {pick(locale, "سجّل الدخول لتشارك سؤالاً أو مشروعاً في المجتمع.", "Log in to post a question or a project in the community.")}
      </Alert>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-primary">
        {pick(locale, "+ اطرح سؤالاً أو شارك مشروعاً", "+ Ask a question or share a project")}
      </button>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError(null);
    const response = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: String(data.get("title") ?? ""),
        body: String(data.get("body") ?? ""),
        kind: String(data.get("kind") ?? "QUESTION"),
      }),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !result.ok) {
      const messages: Record<string, string> = {
        title_short: pick(locale, "العنوان قصير جداً (4 أحرف على الأقل).", "Title is too short (min 4 characters)."),
        body_short: pick(locale, "اكتب تفاصيل أكثر (10 أحرف على الأقل).", "Add more detail (min 10 characters)."),
        rate_limited: pick(locale, "انتظر قليلاً قبل نشر المزيد.", "Wait a moment before posting again."),
      };
      setError(messages[result.error ?? ""] ?? pick(locale, "تعذر النشر. حاول مرة أخرى.", "Could not post. Try again."));
      return;
    }
    form.reset();
    setOpen(false);
    router.refresh();
    router.push(`/community/${result.post.id}`);
  }

  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      {error ? <Alert tone="red">{error}</Alert> : null}
      <div>
        <label className="label" htmlFor="title">
          {pick(locale, "العنوان", "Title")}
        </label>
        <input id="title" name="title" className="input" required minLength={4} placeholder={pick(locale, "سؤال واضح ومحدد", "A clear, specific question")} />
      </div>
      <div>
        <label className="label" htmlFor="kind">
          {pick(locale, "النوع", "Type")}
        </label>
        <select id="kind" name="kind" className="input">
          <option value="QUESTION">{pick(locale, "سؤال", "Question")}</option>
          <option value="PROJECT">{pick(locale, "مشاركة مشروع", "Share a project")}</option>
          <option value="DISCUSSION">{pick(locale, "نقاش", "Discussion")}</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="body">
          {pick(locale, "التفاصيل", "Details")}
        </label>
        <textarea id="body" name="body" rows={5} className="input leading-7" required minLength={10} />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="btn-primary btn-sm">
          {busy ? pick(locale, "جارٍ النشر...", "Posting...") : pick(locale, "نشر", "Post")}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
          {pick(locale, "إلغاء", "Cancel")}
        </button>
      </div>
    </form>
  );
}

export function CommentForm({ postId, locale, loggedIn }: { postId: string; locale: Locale; loggedIn: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loggedIn) {
    return (
      <Alert tone="blue">
        {pick(locale, "سجّل الدخول للرد على هذا الموضوع.", "Log in to reply to this thread.")}
      </Alert>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !result.ok) {
      setError(pick(locale, "تعذر إرسال الرد.", "Could not send the reply."));
      return;
    }
    setBody("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      {error ? <Alert tone="red">{error}</Alert> : null}
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={3}
        className="input leading-7"
        placeholder={pick(locale, "اكتب ردك...", "Write your reply...")}
        required
        minLength={2}
      />
      <button type="submit" disabled={busy || body.trim().length < 2} className="btn-primary btn-sm">
        {busy ? pick(locale, "جارٍ الإرسال...", "Sending...") : pick(locale, "إرسال الرد", "Send reply")}
      </button>
    </form>
  );
}

export function ReportButton({ postId, locale }: { postId: string; locale: Locale }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  async function report() {
    const reason = window.prompt(pick(locale, "سبب الإبلاغ عن هذا المحتوى:", "Reason for reporting this content:"));
    if (reason === null) return;
    setState("busy");
    await fetch(`/api/posts/${postId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    setState("done");
  }

  return (
    <button
      type="button"
      onClick={report}
      disabled={state !== "idle"}
      className="text-[11px] text-silver/40 underline transition hover:text-red-300"
    >
      {state === "done"
        ? pick(locale, "تم الإبلاغ، شكراً لك.", "Reported, thank you.")
        : pick(locale, "إبلاغ عن المحتوى", "Report content")}
    </button>
  );
}
