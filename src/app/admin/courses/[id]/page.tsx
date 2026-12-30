import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card } from "@/components/ui";
import { CourseSettingsForm } from "@/components/admin/course-settings-form";
import { SectionManager } from "@/components/admin/section-manager";

export default async function AdminCourseEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("/admin/courses");
  const { id } = await params;
  const locale = await getLocale();

  const [course, categories] = await Promise.all([
    prisma.course.findUnique({
      where: { id },
      include: {
        sections: {
          orderBy: { order: "asc" },
          include: {
            lessons: { orderBy: { order: "asc" }, include: { video: true } },
          },
        },
      },
    }),
    prisma.category.findMany({ orderBy: { order: "asc" } }),
  ]);

  if (!course) notFound();

  const lessonsCount = course.sections.reduce((total, section) => total + section.lessons.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg">{pick(locale, course.titleAr, course.titleEn)}</h2>
            {course.isPublished ? (
              <Badge tone="green">{pick(locale, "منشور", "Published")}</Badge>
            ) : (
              <Badge tone="amber">{pick(locale, "مسودة", "Draft")}</Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-silver/50">
            {course.sections.length} {pick(locale, "قسم", "sections")} · {lessonsCount}{" "}
            {pick(locale, "درس", "lessons")}
          </p>
        </div>
        <div className="flex gap-2">
          {course.isPublished ? (
            <Link href={`/courses/${course.slug}`} className="btn-ghost btn-sm">
              {pick(locale, "عرض الصفحة", "View page")}
            </Link>
          ) : null}
          <Link href={`/admin/courses/${course.id}/quiz`} className="btn-ghost btn-sm">
            {pick(locale, "اختبارات الكورس", "Course quizzes")}
          </Link>
          <Link href="/admin/courses" className="btn-ghost btn-sm">
            {pick(locale, "كل الكورسات", "All courses")}
          </Link>
        </div>
      </div>

      <SectionManager
        courseId={course.id}
        locale={locale}
        sections={course.sections.map((section) => ({
          id: section.id,
          titleAr: section.titleAr,
          titleEn: section.titleEn,
          order: section.order,
          lessons: section.lessons.map((lesson) => ({
            id: lesson.id,
            titleAr: lesson.titleAr,
            titleEn: lesson.titleEn,
            descriptionAr: lesson.descriptionAr,
            descriptionEn: lesson.descriptionEn,
            order: lesson.order,
            durationSeconds: lesson.durationSeconds,
            isPublished: lesson.isPublished,
            isPreview: lesson.isPreview,
            video: lesson.video
              ? {
                  id: lesson.video.id,
                  provider: lesson.video.provider,
                  storageKey: lesson.video.storageKey,
                  url: lesson.video.url,
                  sizeBytes: lesson.video.sizeBytes,
                  originalName: lesson.video.originalName,
                }
              : null,
          })),
        }))}
      />

      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 text-base">{pick(locale, "بيانات الكورس", "Course details")}</h2>
        <CourseSettingsForm
          mode="edit"
          locale={locale}
          categories={categories}
          initial={{
            id: course.id,
            slug: course.slug,
            titleAr: course.titleAr,
            titleEn: course.titleEn,
            summaryAr: course.summaryAr ?? "",
            summaryEn: course.summaryEn ?? "",
            descriptionAr: course.descriptionAr ?? "",
            descriptionEn: course.descriptionEn ?? "",
            categoryId: course.categoryId ?? "",
            level: course.level,
            instructorName: course.instructorName,
            instructorTitle: course.instructorTitle ?? "",
            instructorBio: course.instructorBio ?? "",
            durationMinutes: course.durationMinutes,
            passScore: course.passScore,
            certificateEnabled: course.certificateEnabled,
            isPublished: course.isPublished,
            coverKey: course.coverKey,
            priceEgp: Math.round(course.priceCents / 100),
            payWallet: course.payWallet ?? "",
            payTelegram: course.payTelegram ?? "",
          }}
        />
      </Card>
    </div>
  );
}
