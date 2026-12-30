"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert, Badge, ProgressBar } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Option = { id: string; textAr: string; textEn: string };
type Question = { id: string; promptAr: string; promptEn: string; points: number; options: Option[] };

type Result = {
  score: number;
  totalPoints: number;
  percent: number;
  passed: boolean;
  passScore: number;
  details: { questionId: string; selectedOptionId: string | null; correctOptionId: string | null; correct: boolean }[];
  certificateSerial: string | null;
};

export function QuizRunner({
  quizId,
  courseSlug,
  questions,
  passScore,
  locale,
  attemptsLeft,
  best,
}: {
  quizId: string;
  courseSlug: string;
  questions: Question[];
  passScore: number;
  locale: Locale;
  attemptsLeft: number | null;
  best: { percent: number; passed: boolean } | null;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (Object.keys(answers).length < questions.length) {
      setError(pick(locale, "أجب على كل الأسئلة قبل الإرسال.", "Answer every question before submitting."));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setError(
          data.error === "attempts_exhausted"
            ? pick(locale, "استنفدت عدد المحاولات المسموح.", "You have used all allowed attempts.")
            : pick(locale, "تعذر إرسال الاختبار. حاول مرة أخرى.", "Could not submit the quiz. Try again.")
        );
        setBusy(false);
        return;
      }
      setResult(data as Result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError(pick(locale, "تعذر الاتصال بالخادم.", "Could not reach the server."));
    }
    setBusy(false);
  }

  if (result) {
    const detailFor = (questionId: string) => result.details.find((detail) => detail.questionId === questionId);
    return (
      <div className="space-y-5">
        <div
          className={cn(
            "card p-6 text-center",
            result.passed ? "border-emerald-500/40 bg-emerald-500/[0.06]" : "border-red-500/40 bg-red-500/[0.06]"
          )}
        >
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-silver/50">
            {pick(locale, "النتيجة", "Result")}
          </p>
          <p className="mt-2 font-display text-4xl font-bold text-white">{result.percent}%</p>
          <p className="mt-1 text-sm text-silver/70">
            {result.score} / {result.totalPoints} {pick(locale, "نقطة", "points")}
          </p>
          <p className={cn("mt-3 text-sm font-semibold", result.passed ? "text-emerald-300" : "text-red-300")}>
            {result.passed
              ? pick(locale, "نجحت في الاختبار.", "You passed the quiz.")
              : pick(locale, `لم تصل إلى درجة النجاح (${result.passScore}%).`, `You did not reach the pass mark (${result.passScore}%).`)}
          </p>
          <div className="mx-auto mt-4 max-w-sm">
            <ProgressBar value={result.percent} />
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {result.certificateSerial ? (
              <Link href={`/certificates/${result.certificateSerial}`} className="btn-primary btn-sm">
                {pick(locale, "استلم شهادتك", "Get your certificate")}
              </Link>
            ) : null}
            <Link href={`/courses/${courseSlug}`} className="btn-ghost btn-sm">
              {pick(locale, "رجوع للكورس", "Back to course")}
            </Link>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setResult(null);
                setAnswers({});
              }}
            >
              {pick(locale, "إعادة المحاولة", "Try again")}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {questions.map((question, index) => {
            const detail = detailFor(question.id);
            return (
              <div
                key={question.id}
                className={cn(
                  "card p-4",
                  detail?.correct ? "border-emerald-500/30" : "border-red-500/30"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-white">
                    {index + 1}. {pick(locale, question.promptAr, question.promptEn)}
                  </p>
                  <Badge tone={detail?.correct ? "green" : "red"}>
                    {detail?.correct ? pick(locale, "صحيح", "Correct") : pick(locale, "خطأ", "Wrong")}
                  </Badge>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {question.options.map((option) => {
                    const selected = detail?.selectedOptionId === option.id;
                    const correct = detail?.correctOptionId === option.id;
                    return (
                      <li
                        key={option.id}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-[13px]",
                          correct
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                            : selected
                              ? "border-red-500/40 bg-red-500/10 text-red-200"
                              : "border-white/5 text-silver/60"
                        )}
                      >
                        {pick(locale, option.textAr, option.textEn)}
                        {correct ? pick(locale, " ← الإجابة الصحيحة", " ← correct answer") : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error ? <Alert tone="red">{error}</Alert> : null}
      {best ? (
        <Alert tone={best.passed ? "green" : "amber"}>
          {pick(locale, `أفضل نتيجة سابقة: ${best.percent}%`, `Best previous score: ${best.percent}%`)}
        </Alert>
      ) : null}
      {attemptsLeft !== null ? (
        <p className="text-xs text-silver/50">
          {pick(locale, `المحاولات المتبقية: ${attemptsLeft}`, `Attempts left: ${attemptsLeft}`)}
        </p>
      ) : null}

      {questions.map((question, index) => (
        <div key={question.id} className="card p-4">
          <p className="text-sm font-semibold text-white">
            {index + 1}. {pick(locale, question.promptAr, question.promptEn)}{" "}
            <span className="text-[11px] font-normal text-silver/40">
              ({question.points} {pick(locale, "نقطة", "pt")})
            </span>
          </p>
          <div className="mt-3 space-y-2">
            {question.options.map((option) => (
              <label
                key={option.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition",
                  answers[question.id] === option.id
                    ? "border-electric/60 bg-electric/10 text-white"
                    : "border-white/10 text-silver/70 hover:border-white/25"
                )}
              >
                <input
                  type="radio"
                  name={`q-${question.id}`}
                  checked={answers[question.id] === option.id}
                  onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}
                  className="h-4 w-4 accent-electric"
                />
                {pick(locale, option.textAr, option.textEn)}
              </label>
            ))}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={submit} disabled={busy} className="btn-primary">
          {busy ? pick(locale, "جارٍ التصحيح...", "Marking...") : pick(locale, "إرسال الاختبار", "Submit quiz")}
        </button>
        <span className="text-xs text-silver/45">
          {pick(locale, `درجة النجاح ${passScore}%`, `Pass mark ${passScore}%`)}
        </span>
      </div>
    </div>
  );
}
