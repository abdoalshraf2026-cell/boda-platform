import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card, EmptyState } from "@/components/ui";
import { CourseRowActions } from "@/components/admin/course-row-actions";
import { CoverImage } from "@/components/course-card";

export default async function AdminCoursesPage() {
  await requireAdmin();
  const locale = await getLocale();

  const courses = await prisma.course.findMany({
    orderBy: [{ isPublished: "asc" }, { updatedAt: "desc" }],
    include: {
      category: true,
      _count: { select: { lessons: true, sections: true, enrollments: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "الكورسات", "Courses")}</h2>
          <p className="text-xs text-silver/50">
            {courses.length} {pick(locale, "كورس", "courses")} ·{" "}
            {courses.filter((course) => course.isPublished).length} {pick(locale, "منشور", "published")}
          </p>
        </div>
        <Link href="/admin/courses/new" className="btn-primary">
          {pick(locale, "+ كورس جديد", "+ New course")}
        </Link>
      </div>

      {courses.length === 0 ? (
        <EmptyState
          title={pick(locale, "لا توجد كورسات بعد", "No courses yet")}
          text={pick(locale, "ابدأ بإنشاء أول كورس ثم أضف الأقسام والدروس والفيديوهات.", "Create your first course, then add sections, lessons and videos.")}
          action={
            <Link href="/admin/courses/new" className="btn-primary btn-sm">
              {pick(locale, "إنشاء كورس", "Create course")}
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {courses.map((course) => (
            <Card key={course.id} className="p-3 sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg border border-white/10">
                  <CoverImage coverKey={course.coverKey} title={course.titleAr} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/courses/${course.id}`} className="truncate text-sm font-semibold text-white hover:text-sky">
                      {pick(locale, course.titleAr, course.titleEn)}
                    </Link>
                    {course.isPublished ? (
                      <Badge tone="green">{pick(locale, "منشور", "Published")}</Badge>
                    ) : (
                      <Badge tone="amber">{pick(locale, "مسودة", "Draft")}</Badge>
                    )}
                    {course.isDemo ? <Badge tone="amber">{pick(locale, "تجريبي", "Demo")}</Badge> : null}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-silver/45">
                    <span>{course.category ? pick(locale, course.category.nameAr, course.category.nameEn) : pick(locale, "بدون مسار", "No track")}</span>
                    <span>{course._count.sections} {pick(locale, "قسم", "sections")}</span>
                    <span>{course._count.lessons} {pick(locale, "درس", "lessons")}</span>
                    <span>{course._count.enrollments} {pick(locale, "طالب", "students")}</span>
                    <span>{formatDate(course.updatedAt, locale)}</span>
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link href={`/admin/courses/${course.id}`} className="btn-ghost btn-sm">
                    {pick(locale, "تحرير", "Edit")}
                  </Link>
                  {course.isPublished ? (
                    <Link href={`/courses/${course.slug}`} className="btn-ghost btn-sm">
                      {pick(locale, "عرض", "View")}
                    </Link>
                  ) : null}
                  <CourseRowActions
                    courseId={course.id}
                    courseSlug={course.slug}
                    isPublished={course.isPublished}
                    locale={locale}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
