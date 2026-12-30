import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Alert, Badge, Card, EmptyState, ProgressBar, Stat } from "@/components/ui";
import { progressForCourses } from "@/lib/courses";
import { CourseCard } from "@/components/course-card";
import { assetUrl } from "@/lib/assets";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = { title: "لوحتي" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser("/dashboard");
  const locale = await getLocale();
  const params = await searchParams;
  const siteContent = await getSiteContent();

  const enrollments = await prisma.enrollment.findMany({
    where: { userId: user.id },
    orderBy: [{ lastActivityAt: "desc" }, { enrolledAt: "desc" }],
    include: {
      course: {
        include: {
          category: true,
          _count: { select: { lessons: true, enrollments: true } },
        },
      },
    },
  });

  const courseIds = enrollments.map((enrollment) => enrollment.courseId);
  const progress = await progressForCourses(user.id, courseIds);
  const completedCourseIds = enrollments.filter((item) => progress.get(item.courseId)?.completed).map((item) => item.courseId);
  const reviewedCourseIds = new Set(
    (await prisma.review.findMany({ where: { userId: user.id, courseId: { in: completedCourseIds } }, select: { courseId: true } })).map((item) => item.courseId)
  );
  const toReview = enrollments.filter((item) => completedCourseIds.includes(item.courseId) && !reviewedCourseIds.has(item.courseId));

  const news = await prisma.announcement.findMany({
    where: { isPublished: true, OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] },
    orderBy: [{ isPinned: "desc" }, { publishAt: "desc" }, { createdAt: "desc" }],
    take: 3,
  });

  const lastLessons = await prisma.lesson.findMany({
    where: {
      id: {
        in: enrollments
          .map((enrollment) => enrollment.lastLessonId)
          .filter((value): value is string => Boolean(value)),
      },
    },
    select: { id: true, titleAr: true, titleEn: true, courseId: true },
  });

  const suggested = await prisma.course.findMany({
    where: { isPublished: true, id: { notIn: courseIds.length ? courseIds : ["none"] } },
    orderBy: { createdAt: "desc" },
    take: 3,
    include: { category: true, _count: { select: { lessons: true, enrollments: true } } },
  });

  const favourites = await prisma.favorite.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 12,
    include: {
      course: { select: { id: true, slug: true, titleAr: true, titleEn: true } },
      lesson: { select: { id: true, titleAr: true, titleEn: true, course: { select: { slug: true, titleAr: true, titleEn: true } } } },
    },
  });

  const completedLessons = Array.from(progress.values()).reduce((total, item) => total + item.completed, 0);
  const totalLessons = Array.from(progress.values()).reduce((total, item) => total + item.total, 0);
  const overallPercent = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const activeEnrollments = enrollments.filter((enrollment) => enrollment.status !== "CANCELLED");
  const resumeEnrollment = activeEnrollments.find((enrollment) => {
    const summary = progress.get(enrollment.courseId);
    return summary && summary.percent > 0 && summary.percent < 100;
  });
  const resumeLesson = resumeEnrollment
    ? lastLessons.find((lesson) => lesson.courseId === resumeEnrollment.courseId)
    : null;

  return (
    <div className="container-boda py-8 sm:py-10">
      {siteContent.dashboardImageKey ? (
        <div className="relative mb-6 overflow-hidden rounded-2xl border border-white/10">
          <div className="absolute inset-0" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={assetUrl(siteContent.dashboardImageKey)} alt="" className="h-full w-full scale-110 object-cover opacity-30 blur-2xl" />
          </div>
          <div className="relative bg-gradient-to-t from-ink-900/90 to-ink-900/30 px-4 py-6" />
        </div>
      ) : null}
      {params.error === "forbidden" ? (
        <div className="mb-6">
          <Alert tone="red">
            {pick(locale, "هذه الصفحة للمسؤولين فقط.", "That page is for administrators only.")}
          </Alert>
        </div>
      ) : null}

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">
            {pick(locale, "لوحة الطالب", "Student dashboard")}
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl">
            {pick(locale, `أهلاً ${user.name}`, `Welcome, ${user.name}`)}
          </h1>
          <p className="mt-2 text-sm text-silver/60">
            {pick(locale, "أكمل من حيث توقفت، تقدمك محفوظ تلقائياً.", "Pick up where you stopped. Your progress is saved automatically.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/courses" className="btn-ghost btn-sm">
            {pick(locale, "استكشف الكورسات", "Explore courses")}
          </Link>
          <Link href="/certificates" className="btn-ghost btn-sm">
            {pick(locale, "شهاداتي", "My certificates")}
          </Link>
          {user.role === "ADMIN" ? (
            <Link href="/admin" className="btn-primary btn-sm">
              {pick(locale, "لوحة التحكم", "Admin panel")}
            </Link>
          ) : null}
        </div>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={pick(locale, "كورساتي", "My courses")} value={`${activeEnrollments.length}`} />
        <Stat
          label={pick(locale, "دروس مكتملة", "Lessons completed")}
          value={`${completedLessons}`}
          hint={`${pick(locale, "من", "of")} ${totalLessons}`}
        />
        <Stat label={pick(locale, "نسبة الإنجاز", "Overall progress")} value={`${overallPercent}%`} />
        <Stat
          label={pick(locale, "كورسات مكتملة", "Completed courses")}
          value={`${activeEnrollments.filter((enrollment) => enrollment.status === "COMPLETED").length}`}
        />
      </div>

      {resumeEnrollment ? (
        <Card className="mb-8 overflow-hidden border-electric/30">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-sky">{pick(locale, "أكمل من حيث توقفت", "Continue where you stopped")}</p>
              <h2 className="mt-1 truncate text-lg">
                {pick(locale, resumeEnrollment.course.titleAr, resumeEnrollment.course.titleEn)}
              </h2>
              {resumeLesson ? (
                <p className="mt-1 truncate text-xs text-silver/55">
                  {pick(locale, "الدرس الأخير", "Last lesson")}:{" "}
                  {pick(locale, resumeLesson.titleAr, resumeLesson.titleEn)}
                </p>
              ) : null}
              <div className="mt-3 max-w-sm">
                <ProgressBar value={progress.get(resumeEnrollment.courseId)?.percent ?? 0} />
              </div>
            </div>
            <Link
              href={
                resumeLesson
                  ? `/learn/${resumeEnrollment.course.slug}/${resumeLesson.id}`
                  : `/courses/${resumeEnrollment.course.slug}`
              }
              className="btn-primary shrink-0"
            >
              {pick(locale, "متابعة التعلم", "Continue learning")}
            </Link>
          </div>
        </Card>
      ) : null}

      {toReview.length ? (
        <section className="mb-8 space-y-2">
          {toReview.map((item) => (
            <div key={item.id} className="glass flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold text-white">
                  {pick(locale, "خلصت الكورس، قيّمه.", "You finished the course, rate it.")}
                </p>
                <p className="mt-1 text-xs text-silver/55">{pick(locale, item.course.titleAr, item.course.titleEn)}</p>
              </div>
              <Link href={`/courses/${item.course.slug}#review`} className="btn-primary btn-sm">
                {pick(locale, "اكتب تقييمك", "Write a review")}
              </Link>
            </div>
          ))}
        </section>
      ) : null}

      {news.length ? (
        <section className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg">{pick(locale, "أخبار المنصة", "Platform news")}</h2>
            <Link href="/announcements" className="text-xs font-semibold text-sky hover:text-white">
              {pick(locale, "كل الأخبار", "All news")}
            </Link>
          </div>
          <div className="space-y-2">
            {news.map((item) => (
              <Link
                key={item.id}
                href="/announcements"
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-sky/30"
              >
                {item.imageKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={assetUrl(item.imageKey)} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover ring-1 ring-white/10" />
                ) : (
                  <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-sky/10 text-sky">•</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    {item.isPinned ? <Badge tone="amber">{pick(locale, "مهم", "Important")}</Badge> : null}
                    <span className="truncate text-sm font-semibold text-white">{pick(locale, item.titleAr, item.titleEn)}</span>
                  </span>
                  <span className="mt-0.5 line-clamp-1 block text-xs text-silver/55">{pick(locale, item.bodyAr, item.bodyEn)}</span>
                  <span className="mt-1 block text-[10px] text-silver/35">{formatDate(item.publishAt ?? item.createdAt, locale)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <h2 className="mb-4 text-lg">{pick(locale, "كورساتي", "My courses")}</h2>
      {activeEnrollments.length === 0 ? (
        <EmptyState
          title={pick(locale, "لم تشترك في كورس بعد", "You have not enrolled in a course yet")}
          text={pick(locale, "اختر كورساً من المكتبة وابدأ أول درس الآن.", "Pick a course from the library and start your first lesson.")}
          action={
            <Link href="/courses" className="btn-primary btn-sm">
              {pick(locale, "تصفح الكورسات", "Browse courses")}
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {activeEnrollments.map((enrollment) => {
            const summary = progress.get(enrollment.courseId);
            const lastLesson = lastLessons.find((lesson) => lesson.courseId === enrollment.courseId);
            return (
              <Card key={enrollment.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base">
                      {pick(locale, enrollment.course.titleAr, enrollment.course.titleEn)}
                    </h3>
                    <p className="mt-1 text-[11px] text-silver/45">
                      {enrollment.course.category
                        ? pick(locale, enrollment.course.category.nameAr, enrollment.course.category.nameEn)
                        : ""}{" "}
                      · {enrollment.course._count.lessons} {pick(locale, "درس", "lessons")}
                    </p>
                  </div>
                  {enrollment.status === "COMPLETED" ? (
                    <Badge tone="green">{pick(locale, "مكتمل", "Completed")}</Badge>
                  ) : (
                    <Badge tone="blue">{pick(locale, "قيد التعلم", "In progress")}</Badge>
                  )}
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-silver/60">
                    <span>
                      {summary?.completed ?? 0}/{summary?.total ?? 0} {pick(locale, "درس", "lessons")}
                    </span>
                    <span className="font-semibold text-white">{summary?.percent ?? 0}%</span>
                  </div>
                  <ProgressBar value={summary?.percent ?? 0} />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-silver/35">
                    {pick(locale, "آخر نشاط", "Last activity")}{" "}
                    {formatDate(enrollment.lastActivityAt ?? enrollment.enrolledAt, locale)}
                  </span>
                  <Link
                    href={
                      lastLesson
                        ? `/learn/${enrollment.course.slug}/${lastLesson.id}`
                        : `/courses/${enrollment.course.slug}`
                    }
                    className="btn-ghost btn-sm"
                  >
                    {summary?.percent === 100
                      ? pick(locale, "مراجعة الكورس", "Review course")
                      : pick(locale, "متابعة", "Continue")}
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {favourites.length ? (
        <div className="mt-12">
          <h2 className="mb-4 text-lg">{pick(locale, "المفضلة", "Saved")}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {favourites.map((item) => (
              <Card key={item.id} className="p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky">
                  {item.course ? pick(locale, "كورس", "Course") : pick(locale, "درس", "Lesson")}
                </p>
                {item.course ? (
                  <Link href={`/courses/${item.course.slug}`} className="mt-1 block text-sm font-semibold text-white hover:text-sky">
                    {pick(locale, item.course.titleAr, item.course.titleEn)}
                  </Link>
                ) : item.lesson ? (
                  <>
                    <Link
                      href={`/learn/${item.lesson.course.slug}/${item.lesson.id}`}
                      className="mt-1 block text-sm font-semibold text-white hover:text-sky"
                    >
                      {pick(locale, item.lesson.titleAr, item.lesson.titleEn)}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-silver/45">
                      {pick(locale, item.lesson.course.titleAr, item.lesson.course.titleEn)}
                    </p>
                  </>
                ) : null}
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {suggested.length ? (
        <div className="mt-12">
          <h2 className="mb-4 text-lg">{pick(locale, "مقترح لك", "Suggested for you")}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {suggested.map((course) => (
              <CourseCard key={course.id} course={course} locale={locale} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
