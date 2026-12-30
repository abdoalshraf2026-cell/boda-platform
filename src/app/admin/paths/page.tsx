import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { Badge, Card } from "@/components/ui";
import { PathActions } from "@/components/admin/path-actions";

export default async function AdminPathsPage() {
  await requireAdmin("/admin/paths");
  const locale = await getLocale();

  const [paths, courses] = await Promise.all([
    prisma.learningPath.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: {
        courses: {
          orderBy: { order: "asc" },
          include: { course: { select: { id: true, titleAr: true, titleEn: true } } },
        },
      },
    }),
    prisma.course.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "desc" },
      select: { id: true, titleAr: true, titleEn: true },
    }),
  ]);

  const visible = paths.filter((path) => path.isVisible);
  const hidden = paths.filter((path) => !path.isVisible);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg">{pick(locale, "المسارات التعليمية", "Learning paths")}</h2>
        <p className="mt-1 max-w-2xl text-xs leading-6 text-silver/50">
          {pick(
            locale,
            "المسار بيظهر للطلاب بس لما تفتحه ويكون فيه كورسات. اللي تحت مخفي ومحدش بيشوفه غيرك.",
            "A path is public only when you switch it on and it has courses. Hidden ones are visible to you alone."
          )}
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-white/5 px-5 py-3">
          <h3 className="text-sm font-semibold text-white">{pick(locale, "ظاهر للطلاب", "Public")}</h3>
        </div>
        {visible.length === 0 ? (
          <p className="px-5 py-5 text-sm text-silver/50">{pick(locale, "مفيش مسار ظاهر.", "Nothing is public.")}</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {visible.map((path) => (
              <li key={path.id} className="px-5 py-4">
                <PathRow path={path} courses={courses} locale={locale} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-white/5 px-5 py-3">
          <h3 className="text-sm font-semibold text-white">
            {pick(locale, "مخفي (جاهز لما تضيف كورساته)", "Hidden (ready for later)")}
          </h3>
        </div>
        {hidden.length === 0 ? (
          <p className="px-5 py-5 text-sm text-silver/50">{pick(locale, "مفيش مسارات مخفية.", "No hidden paths.")}</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {hidden.map((path) => (
              <li key={path.id} className="px-5 py-4">
                <PathRow path={path} courses={courses} locale={locale} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function PathRow({
  path,
  courses,
  locale,
}: {
  path: {
    id: string;
    slug: string;
    titleAr: string;
    titleEn: string;
    isVisible: boolean;
    coverKey: string | null;
    courses: { id: string; courseId: string; course: { id: string; titleAr: string; titleEn: string } }[];
  };
  courses: { id: string; titleAr: string; titleEn: string }[];
  locale: "ar" | "en";
}) {
  const taken = new Set(path.courses.map((row) => row.courseId));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-white">{pick(locale, path.titleAr, path.titleEn)}</p>
          <Badge tone={path.isVisible ? "green" : "neutral"}>
            {path.isVisible ? pick(locale, "ظاهر", "Public") : pick(locale, "مخفي", "Hidden")}
          </Badge>
          <span className="text-[11px] text-silver/40">/{path.slug}</span>
        </div>
        <PathActions id={path.id} isVisible={path.isVisible} locale={locale} coverKey={path.coverKey} courses={courses.filter((c) => !taken.has(c.id))} />
      </div>
      {path.courses.length ? (
        <ol className="flex flex-wrap gap-1.5">
          {path.courses.map((row, index) => (
            <li key={row.id} className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-silver/70">
              <span className="text-electric-400">{index + 1}</span>
              {pick(locale, row.course.titleAr, row.course.titleEn)}
              <PathActions id={path.id} isVisible={path.isVisible} locale={locale} courses={[]} removeCourseId={row.courseId} compact />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-[11px] text-silver/40">{pick(locale, "مفيش كورسات بعد.", "No courses yet.")}</p>
      )}
    </div>
  );
}
