import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import Link from "next/link";
import { CourseCard } from "@/components/course-card";
import { Card, EmptyState, SectionHeading } from "@/components/ui";
import { listCategories, listPublishedCourses, progressForCourses } from "@/lib/courses";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/db";
import { getSiteContent } from "@/lib/site-content";
import { assetUrl } from "@/lib/assets";
import { AdBannerStrip } from "@/components/ad-banner";

export const metadata: Metadata = {
  ...social("/courses"),
  alternates: { canonical: "/courses" },
  title: "الكورسات",
  description:
    "كل كورسات BODA SOFTWARE SOLUTIONS: أساسيات البرمجة، تطوير المواقع، التطبيقات، الذكاء الاصطناعي، البرمجة المتقدمة والأمن السيبراني.",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; level?: string }>;
}) {
  const params = await searchParams;
  const locale = await getLocale();
  const user = await getCurrentUser();
  const siteContent = await getSiteContent();

  const [categories, courses, banners] = await Promise.all([
    listCategories(),
    listPublishedCourses({
      categorySlug: params.category,
      q: params.q?.trim() || undefined,
      level: params.level || undefined,
    }),
    prisma.banner.findMany({ where: { placement: "courses", active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 4 }),
  ]);

  const progress = user
    ? await progressForCourses(user.id, courses.map((course) => course.id))
    : new Map();

  const activeCategory = categories.find((category) => category.slug === params.category);

  return (
    <div className="container-boda py-10 sm:py-14">
      {siteContent.coursesImageKey ? (
        <div
          className="page-backdrop"
          style={{ backgroundImage: `url(${assetUrl(siteContent.coursesImageKey)})` }}
          aria-hidden="true"
        />
      ) : null}

      <SectionHeading
        eyebrow={pick(locale, "المكتبة", "Library")}
        title={
          activeCategory
            ? pick(locale, activeCategory.nameAr, activeCategory.nameEn)
            : pick(locale, "كل الكورسات", "All courses")
        }
        text={pick(
          locale,
          "كورسات عملية مقسمة إلى أقسام ودروس فيديو، مع متابعة تقدم وشهادة إتمام.",
          "Practical courses split into sections and video lessons, with progress tracking and a certificate."
        )}
      />

      {banners.length ? (
        <div className="mb-6">
          <AdBannerStrip banners={banners} locale={locale} />
        </div>
      ) : null}

      <Card className="mb-8 p-4">
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" method="get">
          <div className="flex-1">
            <label className="label" htmlFor="q">
              {pick(locale, "بحث", "Search")}
            </label>
            <input
              id="q"
              name="q"
              defaultValue={params.q ?? ""}
              className="input"
              placeholder={pick(locale, "اسم الكورس أو موضوعه...", "Course name or topic...")}
            />
          </div>
          <div className="sm:w-52">
            <label className="label" htmlFor="level">
              {pick(locale, "المستوى", "Level")}
            </label>
            <select id="level" name="level" defaultValue={params.level ?? ""} className="input">
              <option value="">{pick(locale, "كل المستويات", "All levels")}</option>
              <option value="BEGINNER">{pick(locale, "مبتدئ", "Beginner")}</option>
              <option value="INTERMEDIATE">{pick(locale, "متوسط", "Intermediate")}</option>
              <option value="ADVANCED">{pick(locale, "متقدم", "Advanced")}</option>
            </select>
          </div>
          {params.category ? <input type="hidden" name="category" value={params.category} /> : null}
          <button type="submit" className="btn-primary sm:w-36">
            {pick(locale, "تطبيق", "Apply")}
          </button>
        </form>
      </Card>

      <div className="mb-8 flex flex-wrap gap-2">
        <Link
          href="/courses"
          className={cn(
            "chip transition hover:border-electric/50 hover:text-white",
            !params.category && "border-electric/50 bg-electric/15 text-white"
          )}
        >
          {pick(locale, "الكل", "All")}
        </Link>
        {categories.filter((category) => category._count.courses > 0).map((category) => (
          <Link
            key={category.id}
            href={`/courses?category=${category.slug}`}
            className={cn(
              "chip transition hover:border-electric/50 hover:text-white",
              params.category === category.slug && "border-electric/50 bg-electric/15 text-white"
            )}
          >
            {pick(locale, category.nameAr, category.nameEn)}
            <span className="text-silver/40">{category._count.courses}</span>
          </Link>
        ))}
      </div>

      {courses.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              locale={locale}
              progress={progress.get(course.id) ?? null}
              cta={
                progress.get(course.id)?.completed
                  ? pick(locale, "متابعة الكورس", "Continue course")
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={pick(locale, "لا توجد نتائج", "No results")}
          text={pick(
            locale,
            "جرّب كلمة بحث أخرى أو اختر مساراً مختلفاً.",
            "Try another search term or a different track."
          )}
          action={
            <Link href="/courses" className="btn-ghost btn-sm">
              {pick(locale, "مسح الفلاتر", "Clear filters")}
            </Link>
          }
        />
      )}
    </div>
  );
}
