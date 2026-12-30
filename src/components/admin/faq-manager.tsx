"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge } from "@/components/ui";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

type Faq = {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  order: number;
  isPublished: boolean;
};

export function FaqManager({ faqs, locale }: { faqs: Faq[]; locale: Locale }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  function notify(tone: "green" | "red", text: string) {
    setMessage({ tone, text });
    setTimeout(() => setMessage(null), 4000);
  }

  async function create(formData: FormData) {
    setBusy("create");
    const result = await apiRequest("/api/admin/faqs", "POST", Object.fromEntries(formData));
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الإضافة. اكتب السؤال والجواب.", "Could not add. Enter a question and an answer."));
      return;
    }
    notify("green", pick(locale, "تمت إضافة السؤال.", "Question added."));
    router.refresh();
  }

  async function save(id: string, formData: FormData) {
    setBusy(id);
    const result = await apiRequest(`/api/admin/faqs/${id}`, "PATCH", Object.fromEntries(formData));
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الحفظ.", "Save failed."));
      return;
    }
    notify("green", pick(locale, "تم الحفظ.", "Saved."));
    router.refresh();
  }

  async function toggle(id: string, isPublished: boolean) {
    setBusy(`t-${id}`);
    await apiRequest(`/api/admin/faqs/${id}`, "PATCH", { isPublished: !isPublished });
    setBusy(null);
    router.refresh();
  }

  async function remove(id: string) {
    if (!window.confirm(pick(locale, "حذف السؤال؟", "Delete this question?"))) return;
    setBusy(`d-${id}`);
    await apiRequest(`/api/admin/faqs/${id}`, "DELETE");
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      {faqs.map((faq) => (
        <div key={faq.id} className="card p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold text-white">
                {pick(locale, faq.questionAr, faq.questionEn)}
              </span>
              {faq.isPublished ? (
                <Badge tone="green">{pick(locale, "منشور", "Published")}</Badge>
              ) : (
                <Badge tone="amber">{pick(locale, "مخفي", "Hidden")}</Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setOpen(open === faq.id ? null : faq.id)} className="btn-ghost btn-sm">
                {open === faq.id ? pick(locale, "إغلاق", "Close") : pick(locale, "تحرير", "Edit")}
              </button>
              <button type="button" onClick={() => void toggle(faq.id, faq.isPublished)} disabled={busy === `t-${faq.id}`} className="btn-ghost btn-sm">
                {faq.isPublished ? pick(locale, "إخفاء", "Hide") : pick(locale, "نشر", "Publish")}
              </button>
              <button type="button" onClick={() => void remove(faq.id)} disabled={busy === `d-${faq.id}`} className="btn-danger btn-sm">
                {pick(locale, "حذف", "Delete")}
              </button>
            </div>
          </div>

          {open === faq.id ? (
            <form
              className="mt-3 space-y-3 border-t border-white/5 pt-3"
              onSubmit={(event) => {
                event.preventDefault();
                void save(faq.id, new FormData(event.currentTarget));
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="questionAr" defaultValue={faq.questionAr} className="input" placeholder={pick(locale, "السؤال (عربي)", "Question (Arabic)")} />
                <input name="questionEn" defaultValue={faq.questionEn} className="input" dir="ltr" placeholder="Question (English)" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <textarea name="answerAr" defaultValue={faq.answerAr} rows={4} className="input" placeholder={pick(locale, "الجواب (عربي)", "Answer (Arabic)")} />
                <textarea name="answerEn" defaultValue={faq.answerEn} rows={4} className="input" dir="ltr" placeholder="Answer (English)" />
              </div>
              <div className="flex items-center gap-3">
                <input name="order" type="number" defaultValue={faq.order} className="input w-24" aria-label="order" />
                <button type="submit" disabled={busy === faq.id} className="btn-primary btn-sm">
                  {busy === faq.id ? "..." : pick(locale, "حفظ", "Save")}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      ))}

      <form
        className="card space-y-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          void create(new FormData(form)).then(() => form.reset());
        }}
      >
        <p className="text-xs font-bold text-silver/70">{pick(locale, "سؤال جديد", "New question")}</p>
        <input name="questionAr" className="input" placeholder={pick(locale, "السؤال (عربي)", "Question (Arabic)")} />
        <input name="questionEn" className="input" dir="ltr" placeholder="Question (English)" />
        <textarea name="answerAr" rows={3} className="input" placeholder={pick(locale, "الجواب (عربي)", "Answer (Arabic)")} />
        <textarea name="answerEn" rows={3} className="input" dir="ltr" placeholder="Answer (English)" />
        <button type="submit" disabled={busy === "create"} className="btn-primary btn-sm">
          {pick(locale, "+ إضافة سؤال", "+ Add question")}
        </button>
      </form>
    </div>
  );
}
