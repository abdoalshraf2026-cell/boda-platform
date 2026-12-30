"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge } from "@/components/ui";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

type Option = { id: string; textAr: string; textEn: string; isCorrect: boolean };
type Question = { id: string; promptAr: string; promptEn: string; points: number; order: number; options: Option[] };
type Quiz = {
  id: string;
  titleAr: string;
  titleEn: string;
  passScore: number;
  maxAttempts: number | null;
  isPublished: boolean;
  questions: Question[];
};

export function QuizManager({ courseId, quizzes, locale }: { courseId: string; quizzes: Quiz[]; locale: Locale }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [openQuiz, setOpenQuiz] = useState<string | null>(quizzes[0]?.id ?? null);

  function notify(tone: "green" | "red", text: string) {
    setMessage({ tone, text });
    setTimeout(() => setMessage(null), 4000);
  }

  async function createQuiz(formData: FormData) {
    const titleAr = String(formData.get("titleAr") ?? "").trim();
    const titleEn = String(formData.get("titleEn") ?? "").trim();
    if (!titleAr && !titleEn) {
      notify("red", pick(locale, "اكتب اسم الاختبار.", "Enter a quiz title."));
      return;
    }
    setBusy("create");
    const result = await apiRequest<{ quiz: Quiz }>("/api/admin/quizzes", "POST", {
      courseId,
      titleAr,
      titleEn,
      passScore: Number(formData.get("passScore") ?? 70),
      maxAttempts: String(formData.get("maxAttempts") ?? "").trim() || null,
      isPublished: formData.get("isPublished") === "on",
    });
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر إنشاء الاختبار.", "Could not create the quiz."));
      return;
    }
    notify("green", pick(locale, "تم إنشاء الاختبار.", "Quiz created."));
    router.refresh();
  }

  async function patchQuiz(id: string, patch: Record<string, unknown>, okText: string) {
    setBusy(id);
    const result = await apiRequest(`/api/admin/quizzes/${id}`, "PATCH", patch);
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الحفظ.", "Could not save."));
      return;
    }
    notify("green", okText);
    router.refresh();
  }

  async function deleteQuiz(id: string) {
    if (!window.confirm(pick(locale, "حذف الاختبار وكل أسئلته؟", "Delete this quiz and all its questions?"))) return;
    setBusy(`del-${id}`);
    const result = await apiRequest(`/api/admin/quizzes/${id}`, "DELETE");
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الحذف.", "Delete failed."));
      return;
    }
    notify("green", pick(locale, "تم حذف الاختبار.", "Quiz deleted."));
    router.refresh();
  }

  async function addQuestion(quizId: string, formData: FormData) {
    const promptAr = String(formData.get("promptAr") ?? "").trim();
    const promptEn = String(formData.get("promptEn") ?? "").trim();
    const options = [0, 1, 2, 3].map((index) => ({
      textAr: String(formData.get(`optAr${index}`) ?? "").trim(),
      textEn: String(formData.get(`optEn${index}`) ?? "").trim(),
      isCorrect: String(formData.get("correct") ?? "0") === String(index),
    }));
    setBusy(`q-${quizId}`);
    const result = await apiRequest(`/api/admin/quizzes/${quizId}/questions`, "POST", {
      promptAr,
      promptEn,
      points: Number(formData.get("points") ?? 1),
      options,
    });
    setBusy(null);
    if (!result.ok) {
      const map: Record<string, string> = {
        need_two_options: pick(locale, "أضف اختيارين على الأقل.", "Add at least two options."),
        need_correct_answer: pick(locale, "حدد الإجابة الصحيحة.", "Mark the correct answer."),
        one_correct_answer: pick(locale, "إجابة صحيحة واحدة فقط لكل سؤال.", "Only one correct answer per question."),
        missing_prompt: pick(locale, "اكتب نص السؤال.", "Enter the question text."),
      };
      notify("red", map[result.error ?? ""] ?? pick(locale, "تعذر إضافة السؤال.", "Could not add the question."));
      return;
    }
    notify("green", pick(locale, "تمت إضافة السؤال.", "Question added."));
    router.refresh();
  }

  async function deleteQuestion(id: string) {
    if (!window.confirm(pick(locale, "حذف السؤال؟", "Delete this question?"))) return;
    setBusy(`dq-${id}`);
    const result = await apiRequest(`/api/admin/questions/${id}`, "DELETE");
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الحذف.", "Delete failed."));
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      {quizzes.map((quiz) => (
        <div key={quiz.id} className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-white/5 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOpenQuiz(openQuiz === quiz.id ? null : quiz.id)}
                className="text-sm font-semibold text-white"
              >
                {pick(locale, quiz.titleAr, quiz.titleEn)}
              </button>
              {quiz.isPublished ? (
                <Badge tone="green">{pick(locale, "منشور", "Published")}</Badge>
              ) : (
                <Badge tone="amber">{pick(locale, "مسودة", "Draft")}</Badge>
              )}
              <span className="text-[11px] text-silver/45">
                {quiz.questions.length} {pick(locale, "سؤال", "questions")} · {pick(locale, "النجاح", "pass")}{" "}
                {quiz.passScore}%
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void patchQuiz(
                    quiz.id,
                    { isPublished: !quiz.isPublished },
                    pick(locale, "تم تحديث حالة النشر.", "Publish state updated.")
                  )
                }
                disabled={busy === quiz.id}
                className="btn-ghost btn-sm"
              >
                {quiz.isPublished ? pick(locale, "إخفاء", "Unpublish") : pick(locale, "نشر", "Publish")}
              </button>
              <button type="button" onClick={() => void deleteQuiz(quiz.id)} className="btn-danger btn-sm">
                {pick(locale, "حذف", "Delete")}
              </button>
            </div>
          </div>

          {openQuiz === quiz.id ? (
            <div className="space-y-4 p-4">
              <form
                className="flex flex-col gap-2 sm:flex-row sm:items-end"
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  void patchQuiz(
                    quiz.id,
                    {
                      passScore: Number(data.get("passScore") ?? 70),
                      maxAttempts: String(data.get("maxAttempts") ?? "").trim() || null,
                    },
                    pick(locale, "تم حفظ إعدادات الاختبار.", "Quiz settings saved.")
                  );
                }}
              >
                <div className="w-32">
                  <label className="label">{pick(locale, "درجة النجاح %", "Pass mark %")}</label>
                  <input name="passScore" type="number" min={0} max={100} defaultValue={quiz.passScore} className="input" />
                </div>
                <div className="w-40">
                  <label className="label">{pick(locale, "عدد المحاولات", "Attempts")}</label>
                  <input
                    name="maxAttempts"
                    type="number"
                    min={1}
                    defaultValue={quiz.maxAttempts ?? ""}
                    placeholder={pick(locale, "غير محدود", "Unlimited")}
                    className="input"
                  />
                </div>
                <button type="submit" className="btn-ghost btn-sm">
                  {pick(locale, "حفظ الإعدادات", "Save settings")}
                </button>
              </form>

              <div className="space-y-2">
                {quiz.questions.map((question, index) => (
                  <div key={question.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-white">
                        {index + 1}. {pick(locale, question.promptAr, question.promptEn)}{" "}
                        <span className="text-[11px] text-silver/40">({question.points} pt)</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => void deleteQuestion(question.id)}
                        disabled={busy === `dq-${question.id}`}
                        className="btn-danger btn-sm shrink-0"
                      >
                        {pick(locale, "حذف", "Delete")}
                      </button>
                    </div>
                    <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                      {question.options.map((option) => (
                        <li
                          key={option.id}
                          className={
                            option.isCorrect
                              ? "rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[12px] text-emerald-200"
                              : "rounded-lg border border-white/5 px-2 py-1 text-[12px] text-silver/60"
                          }
                        >
                          {pick(locale, option.textAr, option.textEn)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <form
                className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  void addQuestion(quiz.id, new FormData(form)).then(() => form.reset());
                }}
              >
                <p className="mb-3 text-xs font-bold text-silver/70">{pick(locale, "إضافة سؤال", "Add a question")}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input name="promptAr" className="input" placeholder={pick(locale, "نص السؤال (عربي)", "Question (Arabic)")} />
                  <input name="promptEn" className="input" dir="ltr" placeholder="Question (English)" />
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct"
                        value={index}
                        defaultChecked={index === 0}
                        className="h-4 w-4 accent-emerald-500"
                        aria-label={`correct ${index}`}
                      />
                      <input name={`optAr${index}`} className="input" placeholder={pick(locale, `اختيار ${index + 1} (عربي)`, `Option ${index + 1} (Arabic)`)} />
                      <input name={`optEn${index}`} className="input" dir="ltr" placeholder={`Option ${index + 1}`} />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="text-xs text-silver/60">
                    {pick(locale, "نقاط السؤال", "Points")}
                    <input name="points" type="number" min={1} defaultValue={1} className="input ms-2 inline-block w-20" />
                  </label>
                  <span className="text-[11px] text-silver/40">
                    {pick(locale, "اختر زر الراديو بجانب الإجابة الصحيحة.", "Tick the radio next to the correct answer.")}
                  </span>
                  <button type="submit" disabled={busy === `q-${quiz.id}`} className="btn-primary btn-sm">
                    {pick(locale, "إضافة السؤال", "Add question")}
                  </button>
                </div>
              </form>
            </div>
          ) : null}
        </div>
      ))}

      <form
        className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          void createQuiz(new FormData(form)).then(() => form.reset());
        }}
      >
        <div className="flex-1">
          <label className="label">{pick(locale, "اختبار جديد (عربي)", "New quiz (Arabic)")}</label>
          <input name="titleAr" className="input" placeholder="مثال: اختبار HTML" />
        </div>
        <div className="flex-1">
          <label className="label">{pick(locale, "اختبار جديد (إنجليزي)", "New quiz (English)")}</label>
          <input name="titleEn" className="input" dir="ltr" placeholder="e.g. HTML quiz" />
        </div>
        <div className="w-24">
          <label className="label">{pick(locale, "النجاح %", "Pass %")}</label>
          <input name="passScore" type="number" min={0} max={100} defaultValue={70} className="input" />
        </div>
        <label className="flex items-center gap-2 pb-3 text-xs text-silver/70">
          <input type="checkbox" name="isPublished" className="h-4 w-4 accent-electric" />
          {pick(locale, "نشر", "Publish")}
        </label>
        <button type="submit" disabled={busy === "create"} className="btn-primary">
          {pick(locale, "+ اختبار", "+ Quiz")}
        </button>
      </form>
    </div>
  );
}
