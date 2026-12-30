import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import Link from "next/link";
import { Badge, Card, SectionHeading } from "@/components/ui";
import { listVisiblePaths } from "@/lib/paths";
import { progressForCourses } from "@/lib/courses";
import { getCurrentUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { CoverImage, levelLabel } from "@/components/course-card";

export const metadata: Metadata = {
  ...social("/paths"),
  alternates: { canonical: "/paths" },
  title: "المسارات التعليمية",
  description:
    "مسارات تعليمية مرتبة على منصة BODA: ابدأ من الأساسيات وامشِ خطوة بخطوة لحد الاحتراف، كل مسار مجموعة كورسات مرتبة بالترتيب الصح.",
};

export default async function PathsPage() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  const paths = await listVisiblePaths();

  const courseIds = paths.flatMap((path) => path.courses.map((row) => row.courseId));
  const progress = user ? await progressForCourses(user.id, courseIds) : new Map();

  return (
    <div className="container-boda py-10 sm:py-14">
      <SectionHeading
        eyebrow={pick(locale, "المسارات", "Paths")}
        title={pick(locale, "مسارات تعليمية مرتبة", "Learning paths")}
        text={pick(
          locale,
          "كل مسار مجموعة كورسات بالترتيب، تعرف منه خطوتك الجاية.",
          "Each path is an ordered set of courses, so you always know your next step."
        )}
      />

      {paths.length === 0 ? (
        <Card className="p-6 text-sm text-silver/55">
          {pick(locale, "لسه مفيش مسار مفتوح.", "No path is open yet.")}
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {paths.map((path, index) => {
            const totals = path.courses.map((row) => progress.get(row.courseId)).filter(Boolean);
            const percent = totals.length
              ? Math.round(totals.reduce((sum, item) => sum + (item?.percent ?? 0), 0) / totals.length)
              : 0;
            return (
              <li key={path.id}>
                <Link href={`/paths/${path.slug}`} className="card card-hover block overflow-hidden">
                  <div className="aspect-[16/7]">
                    <CoverImage coverKey={path.coverKey} title={pick(locale, path.titleAr, path.titleEn)} index={index} fit="contain" />
                  </div>
                  <div className="p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Badge tone="blue">{levelLabel(path.level, locale)}</Badge>
                      <span className="text-[11px] text-silver/50">
                        {path.courses.length} {pick(locale, "كورس", "courses")}
                      </span>
                    </div>
                    <h3 className="text-base text-white">{pick(locale, path.titleAr, path.titleEn)}</h3>
                    {path.descriptionAr ? (
                      <p className="mt-2 line-clamp-2 text-xs leading-6 text-silver/60">
                        {pick(locale, path.descriptionAr, path.descriptionEn ?? "")}
                      </p>
                    ) : null}
                    {user && totals.length ? (
                      <p className="mt-3 text-[11px] text-silver/50">
                        {pick(locale, "تقدمك", "Your progress")}: <span className="text-white">{percent}%</span>
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
