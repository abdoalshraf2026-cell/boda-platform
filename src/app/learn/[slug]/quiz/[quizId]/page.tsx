import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card } from "@/components/ui";
import { QuizRunner } from "@/components/quiz-runner";

export const metadata: Metadata = { title: "اختبار", robots: { index: false } };

export default async function QuizPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = await params;
  const user = await requireUser(`/learn/${slug}/quiz/${quizId}`);
  const locale = await getLocale();

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      course: { select: { id: true, slug: true, titleAr: true, titleEn: true, isPublished: true } },
      questions: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } },
    },
  });
  if (!quiz || quiz.course.slug !== slug) notFound();
  if (!quiz.isPublished && user.role !== "ADMIN") notFound();
  if (!quiz.course.isPublished && user.role !== "ADMIN") notFound();

  if (user.role !== "ADMIN") {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: quiz.courseId } },
    });
    if (!enrollment || enrollment.status === "CANCELLED") redirect(`/courses/${slug}`);
  }

  const results = await prisma.quizResult.findMany({
    where: { quizId, userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  const attemptsLeft = quiz.maxAttempts ? Math.max(0, quiz.maxAttempts - results.length) : null;
  const best = results.length
    ? results.reduce(
        (top, row) => {
          const percent = row.totalPoints ? Math.round((row.score / row.totalPoints) * 100) : 0;
          return percent > top.percent ? { percent, passed: row.passed } : top;
        },
        { percent: 0, passed: false }
      )
    : null;

  const exhausted = attemptsLeft !== null && attemptsLeft <= 0 && !best?.passed;

  return (
    <div className="container-boda max-w-3xl py-8">
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-xs text-silver/45">
        <Link href="/courses" className="hover:text-white">
          {pick(locale, "الكورسات", "Courses")}
        </Link>
        <span>/</span>
        <Link href={`/courses/${slug}`} className="hover:text-white">
          {pick(locale, quiz.course.titleAr, quiz.course.titleEn)}
        </Link>
        <span>/</span>
        <span className="text-silver/70">{pick(locale, "الاختبار", "Quiz")}</span>
      </nav>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl">{pick(locale, quiz.titleAr, quiz.titleEn)}</h1>
        <Badge tone="blue">
          {quiz.questions.length} {pick(locale, "سؤال", "questions")}
        </Badge>
        <Badge tone="sky">
          {pick(locale, `النجاح ${quiz.passScore}%`, `Pass ${quiz.passScore}%`)}
        </Badge>
      </div>

      {quiz.questions.length === 0 ? (
        <Card className="p-6 text-sm text-silver/60">
          {pick(locale, "لم تُضف أسئلة لهذا الاختبار بعد.", "No questions have been added to this quiz yet.")}
        </Card>
      ) : exhausted ? (
        <Card className="p-6">
          <p className="text-sm text-red-300">
            {pick(locale, "استنفدت عدد المحاولات المسموح لهذا الاختبار.", "You have used all attempts for this quiz.")}
          </p>
          <Link href={`/courses/${slug}`} className="btn-ghost btn-sm mt-4">
            {pick(locale, "رجوع للكورس", "Back to course")}
          </Link>
        </Card>
      ) : (
        <QuizRunner
          quizId={quiz.id}
          courseSlug={slug}
          passScore={quiz.passScore}
          locale={locale}
          attemptsLeft={attemptsLeft}
          best={best}
          questions={quiz.questions.map((question) => ({
            id: question.id,
            promptAr: question.promptAr,
            promptEn: question.promptEn,
            points: question.points,
            options: question.options.map((option) => ({
              id: option.id,
              textAr: option.textAr,
              textEn: option.textEn,
            })),
          }))}
        />
      )}
    </div>
  );
}
