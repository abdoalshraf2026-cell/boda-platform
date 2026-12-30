import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LessonNotes } from "@/components/lesson-notes";
import { LessonQa } from "@/components/lesson-qa";
import { ReadingLesson } from "@/components/reading-lesson";
import { SaveButton } from "@/components/save-button";
import { VideoPlayer } from "@/components/video-player";
import { Badge, Card, ProgressBar } from "@/components/ui";
import { canAccessCourse, getCourseBySlug, progressForCourses } from "@/lib/courses";
import { readingPages } from "@/lib/access";
import { prisma } from "@/lib/db";
import { formatClock, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { resolveVideo } from "@/lib/video";
import { cn } from "@/lib/utils";
import { assetUrl } from "@/lib/assets";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const course = await getCourseBySlug(slug);
  const lesson = course?.sections.flatMap((section) => section.lessons).find((item) => item.id === lessonId);
  return {
    title: lesson ? `${lesson.titleAr} · ${course?.titleAr}` : "الدرس",
    robots: { index: false, follow: false },
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const user = await requireUser(`/learn/${slug}/${lessonId}`);
  const locale = await getLocale();

  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  if (!course.isPublished && user.role !== "ADMIN") notFound();

  const lessons = course.sections.flatMap((section) =>
    section.lessons.map((lesson) => ({ ...lesson, sectionTitleAr: section.titleAr, sectionTitleEn: section.titleEn, sectionId: section.id }))
  );
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) notFound();
  const lesson = lessons[index];

  const hasAccess = await canAccessCourse(user, course.id);
  const previewAllowed = lesson.isPreview && course.isPublished;
  if (!hasAccess && !previewAllowed) redirect(`/courses/${slug}`);

  const [progressRow, completedRows, note, summary, qa, favourite] = await Promise.all([
    prisma.progress.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } } }),
    prisma.progress.findMany({
      where: { userId: user.id, courseId: course.id, completed: true },
      select: { lessonId: true },
    }),
    prisma.note.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } } }),
    progressForCourses(user.id, [course.id]).then((map) => map.get(course.id)),
    prisma.lessonComment.findMany({
      where: { lessonId, ...(user.role === "ADMIN" ? {} : { status: "PUBLISHED" }) },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { user: { select: { name: true } } },
    }),
    prisma.favorite.findFirst({ where: { userId: user.id, lessonId } }),
  ]);

  const completedIds = new Set(completedRows.map((row) => row.lessonId));
  const video = resolveVideo(lesson.video);
  const prev = index > 0 ? lessons[index - 1] : null;
  const next = index < lessons.length - 1 ? lessons[index + 1] : null;
  const percent = summary?.percent ?? 0;

  return (
    <div className="container-boda py-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap items-center gap-2 text-xs text-silver/45">
          <Link href="/courses" className="hover:text-white">
            {pick(locale, "الكورسات", "Courses")}
          </Link>
          <span>/</span>
          <Link href={`/courses/${course.slug}`} className="hover:text-white">
            {pick(locale, course.titleAr, course.titleEn)}
          </Link>
          <span>/</span>
          <span className="text-silver/70">{pick(locale, lesson.titleAr, lesson.titleEn)}</span>
        </nav>
        {summary ? (
          <div className="flex min-w-[180px] items-center gap-3">
            <ProgressBar value={percent} className="w-28" />
            <span className="text-xs font-semibold text-white">
              {summary.completed}/{summary.total} · {percent}%
            </span>
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="min-w-0">
          <div className="mb-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone="blue">
                {pick(locale, "الدرس", "Lesson")} {index + 1} / {lessons.length}
              </Badge>
              <span className="text-[11px] text-silver/45">
                {pick(locale, lesson.sectionTitleAr, lesson.sectionTitleEn)}
              </span>
              {lesson.durationSeconds ? (
                <span className="font-mono text-[11px] text-silver/40">{formatClock(lesson.durationSeconds)}</span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-xl leading-8 sm:text-2xl">{pick(locale, lesson.titleAr, lesson.titleEn)}</h1>
              <SaveButton lessonId={lesson.id} saved={Boolean(favourite)} loggedIn locale={locale} compact />
            </div>
            {lesson.descriptionAr || lesson.descriptionEn ? (
              <p className="prose-boda mt-3">{pick(locale, lesson.descriptionAr ?? "", lesson.descriptionEn ?? "")}</p>
            ) : null}
          </div>

          {lesson.kind === "READING" ? (
            <ReadingLesson
              lessonId={lesson.id}
              pages={readingPages(lesson.pagesJson).map((_, index) => `/api/reading/${lesson.id}/${index}`)}
              locale={locale}
              completed={progressRow?.completed ?? false}
            />
          ) : video.kind === "file" ? (
            <VideoPlayer
              src={video.src}
              poster={course.coverKey ? assetUrl(course.coverKey) : null}
              lessonId={lesson.id}
              startAt={progressRow?.positionSeconds ?? 0}
              completed={progressRow?.completed ?? false}
              locale={locale}
              external={video.external}
              watermark={{ name: user.name, email: user.email }}
            />
          ) : video.kind === "embed" ? (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
              <iframe
                src={video.src}
                title={pick(locale, lesson.titleAr, lesson.titleEn)}
                className="aspect-video w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <VideoPlayer
              src={null}
              lessonId={lesson.id}
              startAt={0}
              completed={progressRow?.completed ?? false}
              locale={locale}
            />
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {prev ? (
              <Link href={`/learn/${course.slug}/${prev.id}`} className="btn-ghost justify-start">
                <span className="text-silver/50">→</span>
                <span className="truncate text-start">
                  <span className="block text-[10px] font-normal text-silver/45">
                    {pick(locale, "الدرس السابق", "Previous lesson")}
                  </span>
                  {pick(locale, prev.titleAr, prev.titleEn)}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/learn/${course.slug}/${next.id}`} className="btn-primary justify-end">
                <span className="truncate text-end">
                  <span className="block text-[10px] font-normal text-white/70">
                    {pick(locale, "الدرس التالي", "Next lesson")}
                  </span>
                  {pick(locale, next.titleAr, next.titleEn)}
                </span>
                <span>←</span>
              </Link>
            ) : (
              <Link href={`/courses/${course.slug}`} className="btn-primary justify-end">
                {pick(locale, "إلى صفحة الكورس", "Back to course")}
              </Link>
            )}
          </div>

          <Card className="mt-6 p-5">
            <LessonNotes lessonId={lesson.id} initialBody={note?.body ?? ""} locale={locale} />
          </Card>

          <Card className="mt-4 p-5">
            <h2 className="mb-3 text-base">{pick(locale, "أسئلة وملاحظات على الدرس", "Lesson questions")}</h2>
            <LessonQa
              lessonId={lesson.id}
              locale={locale}
              loggedIn={Boolean(user)}
              isAdmin={user.role === "ADMIN"}
              currentUserId={user.id}
              comments={qa.map((comment) => ({
                id: comment.id,
                parentId: comment.parentId,
                userId: comment.userId,
                body: comment.body,
                status: comment.status,
                createdAt: comment.createdAt.toISOString(),
                userName: comment.user.name,
              }))}
            />
          </Card>
        </div>

        <aside className="lg:sticky lg:top-24">
          <Card className="overflow-hidden">
            <div className="border-b border-white/5 px-4 py-3">
              <p className="text-xs font-semibold text-silver/50">
                {pick(locale, "محتوى الكورس", "Course content")}
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-white">
                {pick(locale, course.titleAr, course.titleEn)}
              </p>
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              {course.sections.map((section, sectionIndex) => (
                <div key={section.id} className="border-b border-white/5 last:border-0">
                  <div className="flex items-center justify-between gap-2 bg-white/[0.02] px-4 py-2.5">
                    <p className="text-[11px] font-bold text-silver/60">
                      {sectionIndex + 1}. {pick(locale, section.titleAr, section.titleEn)}
                    </p>
                    <span className="text-[10px] text-silver/35">{section.lessons.length}</span>
                  </div>
                  <ul>
                    {section.lessons.map((item) => {
                      const active = item.id === lesson.id;
                      const done = completedIds.has(item.id);
                      return (
                        <li key={item.id}>
                          <Link
                            href={`/learn/${course.slug}/${item.id}`}
                            className={cn(
                              "flex items-center gap-2.5 px-4 py-2.5 text-xs transition",
                              active
                                ? "border-s-2 border-electric bg-electric/10 text-white"
                                : "border-s-2 border-transparent text-silver/65 hover:bg-white/5 hover:text-white"
                            )}
                          >
                            <span
                              className={cn(
                                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px]",
                                done
                                  ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300"
                                  : active
                                    ? "border-electric text-electric-400"
                                    : "border-white/20 text-transparent"
                              )}
                            >
                              ✓
                            </span>
                            <span className="flex-1 leading-5">{pick(locale, item.titleAr, item.titleEn)}</span>
                            <span className="font-mono text-[10px] text-silver/35">
                              {item.durationSeconds ? formatClock(item.durationSeconds) : ""}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </Card>

          <Link href={`/courses/${course.slug}`} className="btn-ghost btn-sm mt-3 w-full">
            {pick(locale, "تفاصيل الكورس", "Course details")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
