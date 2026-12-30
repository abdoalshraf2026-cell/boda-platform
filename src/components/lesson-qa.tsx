"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { formatDate, pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Comment = {
  id: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  status: string;
  userName: string;
  userId: string;
};

export function LessonQa({
  lessonId,
  comments,
  locale,
  loggedIn,
  isAdmin,
  currentUserId,
}: {
  lessonId: string;
  comments: Comment[];
  locale: Locale;
  loggedIn: boolean;
  isAdmin: boolean;
  currentUserId?: string;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(text: string, parentId: string | null) {
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/lessons/${lessonId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: text, parentId }),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok || !result.ok) {
      setError(pick(locale, "تعذر إرسال الرسالة.", "Could not post your message."));
      return;
    }
    setBody("");
    setReplyBody("");
    setReplyTo(null);
    router.refresh();
  }

  async function moderate(id: string, action: "hide" | "show" | "delete") {
    if (action === "delete") {
      if (!window.confirm(pick(locale, "حذف التعليق؟", "Delete this comment?"))) return;
      await fetch(`/api/admin/lesson-comments/${id}`, { method: "DELETE" });
    } else {
      await fetch(`/api/admin/lesson-comments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action === "hide" ? "HIDDEN" : "PUBLISHED" }),
      });
    }
    router.refresh();
  }

  const roots = comments.filter((comment) => !comment.parentId);
  const repliesOf = (id: string) => comments.filter((comment) => comment.parentId === id);

  function renderComment(comment: Comment, isReply = false) {
    return (
      <li
        key={comment.id}
        className={cn(
          "rounded-xl border px-3 py-2.5",
          comment.status === "HIDDEN"
            ? "border-amber-500/30 bg-amber-500/[0.06]"
            : isReply
              ? "border-white/10 bg-white/[0.01]"
              : "border-white/10 bg-white/[0.02]",
          isReply && "ms-4 mt-2"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold text-white">
            {comment.userName}
            {comment.status === "HIDDEN" ? (
              <span className="ms-2 text-[10px] font-normal text-amber-300">{pick(locale, "مخفي", "hidden")}</span>
            ) : null}
          </p>
          <span className="text-[10px] text-silver/35">{formatDate(comment.createdAt, locale)}</span>
        </div>
        <p className="mt-1 whitespace-pre-line text-sm leading-7 text-silver/70">{comment.body}</p>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          {loggedIn && !isReply ? (
            <button
              type="button"
              onClick={() => {
                setReplyTo(replyTo === comment.id ? null : comment.id);
                setReplyBody("");
              }}
              className="text-[10px] text-sky/80 underline hover:text-white"
            >
              {pick(locale, "رد", "Reply")}
            </button>
          ) : null}
          {isAdmin ? (
            <>
              <button
                type="button"
                onClick={() => void moderate(comment.id, comment.status === "HIDDEN" ? "show" : "hide")}
                className="text-[10px] text-silver/50 underline hover:text-white"
              >
                {comment.status === "HIDDEN" ? pick(locale, "إظهار", "Show") : pick(locale, "إخفاء", "Hide")}
              </button>
              <button
                type="button"
                onClick={() => void moderate(comment.id, "delete")}
                className="text-[10px] text-red-300/70 underline hover:text-red-200"
              >
                {pick(locale, "حذف", "Delete")}
              </button>
            </>
          ) : null}
        </div>

        {replyTo === comment.id ? (
          <div className="mt-2 space-y-1.5">
            <textarea
              value={replyBody}
              onChange={(event) => setReplyBody(event.target.value)}
              rows={2}
              className="input text-sm leading-6"
              placeholder={pick(locale, "اكتب ردك...", "Write your reply...")}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void send(replyBody, comment.id)}
                disabled={busy || replyBody.trim().length < 2}
                className="btn-primary btn-sm"
              >
                {busy ? "..." : pick(locale, "إرسال الرد", "Send reply")}
              </button>
              <button type="button" onClick={() => setReplyTo(null)} className="btn-ghost btn-sm">
                {pick(locale, "إلغاء", "Cancel")}
              </button>
            </div>
          </div>
        ) : null}
      </li>
    );
  }

  return (
    <div className="space-y-4">
      {loggedIn ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(body, null);
          }}
          className="space-y-2"
        >
          {error ? <Alert tone="red">{error}</Alert> : null}
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            className="input leading-7"
            placeholder={pick(locale, "اسأل عن أي نقطة في الدرس...", "Ask about anything in this lesson...")}
            required
            minLength={2}
          />
          <button type="submit" disabled={busy || body.trim().length < 2} className="btn-primary btn-sm">
            {busy ? pick(locale, "جارٍ الإرسال...", "Sending...") : pick(locale, "أرسل السؤال", "Post question")}
          </button>
        </form>
      ) : (
        <Alert tone="blue">{pick(locale, "سجّل الدخول لتشارك سؤالك عن الدرس.", "Log in to ask a question about this lesson.")}</Alert>
      )}

      {roots.length === 0 ? (
        <p className="text-xs text-silver/40">{pick(locale, "لا أسئلة على هذا الدرس بعد.", "No questions on this lesson yet.")}</p>
      ) : (
        <ul className="space-y-2">
          {roots.map((comment) => (
            <li key={comment.id}>
              <ul>{renderComment(comment)}</ul>
              {repliesOf(comment.id).length ? <ul>{repliesOf(comment.id).map((reply) => renderComment(reply, true))}</ul> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
