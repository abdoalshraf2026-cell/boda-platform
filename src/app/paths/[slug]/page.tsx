import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, ProgressBar } from "@/components/ui";
import { CoverImage, levelLabel } from "@/components/course-card";
import { getPathBySlug } from "@/lib/paths";
import { canAccessCourse, progressForCourses } from "@/lib/courses";
import { getCurrentUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { formatDurationLabel, pick } from "@/lib/i18n";
import { priceLabel } from "@/lib/access";
import { assetUrl } from "@/lib/assets";
import { OG_IMAGE } from "@/lib/site-url";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const path = await getPathBySlug(slug);
  if (!path) return { title: "المسار غير موجود" };
  const description =
    path.descriptionAr?.slice(0, 155) ||
    `مسار تعليمي على منصة BODA: ${path.titleAr}. ${path.courses.length} كورس مرتبين خطوة بخطوة.`;
  const image = `/og/path/${path.slug}`;
  return {
    title: path.titleAr,
    description,
    alternates: { canonical: `/paths/${path.slug}` },
    openGraph: {
      title: path.titleAr,
      description,
      url: `/paths/${path.slug}`,
      images: [{ url: image, width: 1200, height: 630, alt: path.titleAr }],
    },
    twitter: { card: "summary_large_image", title: path.titleAr, description, images: [image] },
  };
}

export default async function PathPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const user = await getCurrentUser();
  const path = await getPathBySlug(slug);
  if (!path || (!path.isVisible && user?.role !== "ADMIN")) notFound();

  const courseIds = path.courses.map((row) => row.courseId);
  const progress = user ? await progressForCourses(user.id, courseIds) : new Map();
  const access = new Map<string, boolean>();
  if (user) {
    for (const id of courseIds) access.set(id, await canAccessCourse(user, id));
  }

  return (
    <div className="container-boda py-8 sm:py-12">
      <nav className="mb-5 flex items-center gap-2 text-xs text-silver/45">
        <Link href="/paths" className="hover:text-white">{pick(locale, "المسارات", "Paths")}</Link>
        <span>/</span>
        <span className="text-silver/70">{pick(locale, path.titleAr, path.titleEn)}</span>
      </nav>

      <div className={path.coverKey ? "mb-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center" : ""}>
        {path.coverKey ? (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(path.coverKey)}
              alt={pick(locale, path.titleAr, path.titleEn)}
              className="mx-auto block max-h-[440px] w-full object-contain"
            />
          </div>
        ) : null}
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge tone="blue">{levelLabel(path.level, locale)}</Badge>
            <span className="text-xs text-silver/50">
              {path.courses.length} {pick(locale, "كورس بالترتيب", "courses in order")}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl">{pick(locale, path.titleAr, path.titleEn)}</h1>
          {path.descriptionAr ? (
            <p className="mt-3 max-w-2xl text-sm leading-8 text-silver/70">
              {pick(locale, path.descriptionAr, path.descriptionEn ?? "")}
            </p>
          ) : null}
        </div>
      </div>

      <ol className="mt-8 space-y-3">
        {path.courses.map((row, index) => {
          const summary = progress.get(row.courseId);
          const unlocked = access.get(row.courseId) ?? false;
          return (
            <li key={row.id}>
              <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-electric/15 text-xs font-bold text-electric-400">
                    {index + 1}
                  </span>
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-white/10">
                    <CoverImage coverKey={row.course.coverKey} title={pick(locale, row.course.titleAr, row.course.titleEn)} />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/courses/${row.course.slug}`} className="text-sm font-semibold text-white hover:text-sky">
                    {pick(locale, row.course.titleAr, row.course.titleEn)}
                  </Link>
                  <p className="mt-1 text-[11px] text-silver/50">
                    {row.course._count.lessons} {pick(locale, "درس", "lessons")}
                    {row.course.durationMinutes > 0
                      ? ` · ${formatDurationLabel(row.course.durationMinutes, locale)}`
                      : row.course.readingPages > 0
                        ? ` · ${pick(locale, "قراءة", "reading")}`
                        : ""}{" "}
                    · {priceLabel(row.course, locale)}
                  </p>
                  {summary ? (
                    <div className="mt-2 flex items-center gap-2">
                      <ProgressBar value={summary.percent} className="w-32" />
                      <span className="text-[10px] text-silver/45">{summary.percent}%</span>
                    </div>
                  ) : null}
                </div>
                <Link
                  href={`/courses/${row.course.slug}`}
                  className="btn-ghost btn-sm shrink-0"
                >
                  {unlocked
                    ? pick(locale, "كمّل", "Continue")
                    : pick(locale, "افتح الكورس", "Open course")}
                </Link>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
