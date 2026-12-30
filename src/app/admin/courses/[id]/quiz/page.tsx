import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { QuizManager } from "@/components/admin/quiz-manager";

export default async function AdminQuizPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("/admin/courses");
  const { id } = await params;
  const locale = await getLocale();

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      quizzes: {
        orderBy: { createdAt: "asc" },
        include: { questions: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } } },
      },
    },
  });
  if (!course) notFound();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "اختبارات الكورس", "Course quizzes")}</h2>
          <p className="text-xs text-silver/50">{pick(locale, course.titleAr, course.titleEn)}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/courses/${course.id}`} className="btn-ghost btn-sm">
            {pick(locale, "محرر الكورس", "Course editor")}
          </Link>
          <Link href="/admin/courses" className="btn-ghost btn-sm">
            {pick(locale, "كل الكورسات", "All courses")}
          </Link>
        </div>
      </div>

      <QuizManager
        courseId={course.id}
        locale={locale}
        quizzes={course.quizzes.map((quiz) => ({
          id: quiz.id,
          titleAr: quiz.titleAr,
          titleEn: quiz.titleEn,
          passScore: quiz.passScore,
          maxAttempts: quiz.maxAttempts,
          isPublished: quiz.isPublished,
          questions: quiz.questions.map((question) => ({
            id: question.id,
            promptAr: question.promptAr,
            promptEn: question.promptEn,
            points: question.points,
            order: question.order,
            options: question.options.map((option) => ({
              id: option.id,
              textAr: option.textAr,
              textEn: option.textEn,
              isCorrect: option.isCorrect,
            })),
          })),
        }))}
      />
    </div>
  );
}
