import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { formatDate, pick } from "@/lib/i18n";
import { Badge, Card, ProgressBar, Stat } from "@/components/ui";
import { StudentActions } from "@/components/admin/student-actions";
import { ResetLinkButton } from "@/components/admin/reset-link";
import { progressForCourses } from "@/lib/courses";

export default async function AdminStudentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("/admin/students");
  const { id } = await params;
  const locale = await getLocale();

  const student = await prisma.user.findUnique({
    where: { id },
    include: {
      profile: true,
      enrollments: {
        orderBy: { enrolledAt: "desc" },
        include: { course: { select: { id: true, slug: true, titleAr: true, titleEn: true, _count: { select: { lessons: true } } } } },
      },
      certificates: { orderBy: { issuedAt: "desc" } },
      quizResults: { orderBy: { createdAt: "desc" }, take: 10, include: { quiz: { select: { titleAr: true, titleEn: true } } } },
      _count: { select: { progress: true, notes: true, posts: true, comments: true } },
    },
  });
  if (!student) notFound();

  const progress = await progressForCourses(
    student.id,
    student.enrollments.map((enrollment) => enrollment.courseId)
  );
  const completed = Array.from(progress.values()).reduce((total, item) => total + item.completed, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{student.name}</h2>
          <p className="text-xs text-silver/50" dir="ltr">
            {student.email}
          </p>
        </div>
        <Link href="/admin/students" className="btn-ghost btn-sm">
          {pick(locale, "كل الطلاب", "All students")}
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={pick(locale, "الكورسات", "Courses")} value={`${student.enrollments.length}`} />
        <Stat label={pick(locale, "دروس مكتملة", "Lessons done")} value={`${completed}`} />
        <Stat label={pick(locale, "الشهادات", "Certificates")} value={`${student.certificates.length}`} />
        <Stat label={pick(locale, "ملاحظات", "Notes")} value={`${student._count.notes}`} />
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={student.role === "ADMIN" ? "blue" : "neutral"}>
              {student.role === "ADMIN" ? pick(locale, "مسؤول", "Admin") : pick(locale, "طالب", "Student")}
            </Badge>
            <Badge tone={student.status === "ACTIVE" ? "green" : "red"}>
              {student.status === "ACTIVE" ? pick(locale, "نشط", "Active") : pick(locale, "موقوف", "Disabled")}
            </Badge>
            <span className="text-[11px] text-silver/45">
              {pick(locale, "انضم", "Joined")} {formatDate(student.createdAt, locale)}
              {student.lastLoginAt
                ? ` · ${pick(locale, "آخر دخول", "Last login")} ${formatDate(student.lastLoginAt, locale)}`
                : ""}
            </span>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <StudentActions userId={student.id} role={student.role} status={student.status} isSelf={false} locale={locale} />
            <ResetLinkButton userId={student.id} locale={locale} />
          </div>
        </div>
        {student.profile?.headline || student.profile?.bio ? (
          <p className="mt-3 text-sm text-silver/60">
            {student.profile?.headline}
            {student.profile?.bio ? ` — ${student.profile.bio}` : ""}
          </p>
        ) : null}
      </Card>

      <div>
        <h3 className="mb-3 text-base">{pick(locale, "الكورسات والتقدم", "Courses and progress")}</h3>
        {student.enrollments.length === 0 ? (
          <Card className="p-4 text-sm text-silver/50">{pick(locale, "لم يشترك في أي كورس.", "Not enrolled in any course.")}</Card>
        ) : (
          <div className="space-y-2">
            {student.enrollments.map((enrollment) => {
              const summary = progress.get(enrollment.courseId);
              return (
                <Card key={enrollment.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/courses/${enrollment.course.slug}`} className="text-sm font-semibold text-white hover:text-sky">
                      {pick(locale, enrollment.course.titleAr, enrollment.course.titleEn)}
                    </Link>
                    <Badge tone={enrollment.status === "COMPLETED" ? "green" : "blue"}>
                      {enrollment.status === "COMPLETED" ? pick(locale, "مكتمل", "Completed") : pick(locale, "قيد التعلم", "In progress")}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <ProgressBar value={summary?.percent ?? 0} className="flex-1" />
                    <span className="text-[11px] text-silver/60">
                      {summary?.completed ?? 0}/{summary?.total ?? 0} · {summary?.percent ?? 0}%
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-silver/35">
                    {pick(locale, "آخر نشاط", "Last activity")}{" "}
                    {formatDate(enrollment.lastActivityAt ?? enrollment.enrolledAt, locale)}
                  </p>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-base">{pick(locale, "الشهادات", "Certificates")}</h3>
          {student.certificates.length === 0 ? (
            <Card className="p-4 text-sm text-silver/50">{pick(locale, "لا شهادات بعد.", "No certificates yet.")}</Card>
          ) : (
            <div className="space-y-2">
              {student.certificates.map((certificate) => (
                <Card key={certificate.id} className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">{pick(locale, certificate.courseTitleAr, certificate.courseTitleEn)}</p>
                    <p className="font-mono text-[10px] text-sky" dir="ltr">
                      {certificate.serial}
                    </p>
                  </div>
                  <Link href={`/certificates/${certificate.serial}`} className="btn-ghost btn-sm shrink-0">
                    {pick(locale, "عرض", "View")}
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-3 text-base">{pick(locale, "نتائج الاختبارات", "Quiz results")}</h3>
          {student.quizResults.length === 0 ? (
            <Card className="p-4 text-sm text-silver/50">{pick(locale, "لا نتائج بعد.", "No results yet.")}</Card>
          ) : (
            <div className="space-y-2">
              {student.quizResults.map((result) => (
                <Card key={result.id} className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">{pick(locale, result.quiz.titleAr, result.quiz.titleEn)}</p>
                    <p className="text-[10px] text-silver/40">{formatDate(result.createdAt, locale)}</p>
                  </div>
                  <Badge tone={result.passed ? "green" : "red"}>
                    {result.totalPoints ? Math.round((result.score / result.totalPoints) * 100) : 0}%
                  </Badge>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
