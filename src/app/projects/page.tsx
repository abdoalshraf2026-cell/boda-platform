import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";
import { assetUrl } from "@/lib/assets";
import { getCurrentUser } from "@/lib/session";
import { getSiteContent } from "@/lib/site-content";
import { ProjectSubmit } from "@/components/project-submit";
import { ProjectOwnerActions } from "@/components/project-owner-actions";

export const metadata: Metadata = {
  ...social("/projects"),
  alternates: { canonical: "/projects" },
  title: "المشاريع",
  description: "مشاريع الطلاب على منصة BODA: مشاريع حقيقية بناها الطلبة داخل الكورسات، بصور ووصف ولينك تجربة.",
};

const TRACKS: Array<{ key: string; ar: string; en: string }> = [
  { key: "", ar: "الكل", en: "All" },
  { key: "student", ar: "مشاريع الطلاب", en: "Student projects" },
  { key: "html-css", ar: "HTML/CSS", en: "HTML/CSS" },
  { key: "javascript", ar: "JavaScript", en: "JavaScript" },
  { key: "python", ar: "Python", en: "Python" },
  { key: "react", ar: "React", en: "React" },
  { key: "mobile", ar: "تطبيقات الموبايل", en: "Mobile" },
  { key: "ai", ar: "الذكاء الاصطناعي", en: "AI" },
];

const LEVEL: Record<string, { ar: string; en: string }> = {
  BEGINNER: { ar: "مبتدئ", en: "Beginner" },
  INTERMEDIATE: { ar: "متوسط", en: "Intermediate" },
  ADVANCED: { ar: "متقدم", en: "Advanced" },
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ track?: string }>;
}) {
  const params = await searchParams;
  const locale = await getLocale();
  const track = params.track ?? "";
  const [user, siteContent] = await Promise.all([getCurrentUser(), getSiteContent()]);

  const [projects, courses] = await Promise.all([
    prisma.project.findMany({
      where: { isPublished: true, ...(track ? { track } : {}) },
      orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { createdAt: "desc" }],
      include: {
        author: { select: { id: true, name: true } },
        course: { select: { titleAr: true, titleEn: true, slug: true } },
      },
    }),
    user
      ? prisma.course.findMany({
          where: { isPublished: true },
          orderBy: [{ createdAt: "asc" }],
          select: { id: true, titleAr: true, titleEn: true },
        })
      : Promise.resolve([]),
  ]);

  return (
    <div>
      <section className="relative isolate overflow-hidden border-b border-white/10">
        {siteContent.projectsImageKey ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={assetUrl(siteContent.projectsImageKey)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            aria-hidden="true"
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(120%_140%_at_15%_0%,rgba(8,123,255,0.35),rgba(3,5,10,1))]" aria-hidden="true" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(3,5,10,0.25) 0%, rgba(3,5,10,0.55) 45%, rgba(3,5,10,0.88) 100%)",
          }}
          aria-hidden="true"
        />
        <div className="container-boda relative py-12 sm:py-16">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-sky">
            {pick(locale, "تطبيق عملي", "Practice")}
          </p>
          <h1 className="text-3xl text-white sm:text-4xl">{pick(locale, "المشاريع", "Projects")}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
            {pick(
              locale,
              "مشاريع بناها الطلبة داخل الكورسات، ومشاريع عملية تتبعها خطوة بخطوة. أي طالب مسجّل يقدر يعرض مشروعه هنا.",
              "Projects students built inside the courses, plus guided builds you can follow. Any signed-in student can show their work here."
            )}
          </p>
        </div>
      </section>

      <div className="container-boda py-8 sm:py-10">
        <ProjectSubmit locale={locale} courses={courses} signedIn={Boolean(user)} />

        <div className="mb-8 flex flex-wrap gap-2">
          {TRACKS.map((item) => (
            <Link
              key={item.key || "all"}
              href={item.key ? `/projects?track=${item.key}` : "/projects"}
              className={cn(
                "chip transition hover:border-electric/50 hover:text-white",
                (track || "") === item.key && "border-electric/50 bg-electric/15 text-white"
              )}
            >
              {pick(locale, item.ar, item.en)}
            </Link>
          ))}
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title={pick(locale, "لا توجد مشاريع منشورة بعد", "No published projects yet")}
            text={pick(locale, "كن أول واحد يعرض مشروعه على المنصة.", "Be the first to show a project here.")}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => {
              const isMine = Boolean(user && project.authorId && project.authorId === user.id);
              const trackLabel = TRACKS.find((item) => item.key === project.track);
              return (
                <Card key={project.id} className="card-hover flex flex-col overflow-hidden">
                  <Link href={`/projects/${project.slug}`} className="block aspect-video overflow-hidden bg-ink-800">
                    {project.imageKey ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={assetUrl(project.imageKey)}
                        alt={pick(locale, project.titleAr, project.titleEn)}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[radial-gradient(120%_120%_at_20%_0%,rgba(8,123,255,0.35),rgba(5,7,13,0.9))]">
                        <span className="font-mono text-2xl text-white/25">{"{ }"}</span>
                      </div>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {project.isFeatured ? <Badge tone="amber">{pick(locale, "مميّز", "Featured")}</Badge> : null}
                      {project.authorId ? (
                        <Badge tone="sky">{pick(locale, "مشروع طالب", "Student")}</Badge>
                      ) : (
                        <Badge tone="sky">{trackLabel ? pick(locale, trackLabel.ar, trackLabel.en) : project.track}</Badge>
                      )}
                      <Badge tone="blue">
                        {pick(locale, LEVEL[project.difficulty]?.ar ?? "", LEVEL[project.difficulty]?.en ?? "")}
                      </Badge>
                    </div>
                    <h3 className="mt-3 text-base">
                      <Link href={`/projects/${project.slug}`} className="transition hover:text-sky">
                        {pick(locale, project.titleAr, project.titleEn)}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-silver/60">
                      {pick(locale, project.briefAr, project.briefEn)}
                    </p>
                    {project.author ? (
                      <p className="mt-3 text-[11px] text-silver/45">
                        {pick(locale, "بواسطة", "By")} {project.author.name}
                      </p>
                    ) : null}
                    {project.course ? (
                      <p className="mt-1 text-[11px] text-silver/45">
                        {pick(locale, "من كورس", "From")}{" "}
                        <Link href={`/courses/${project.course.slug}`} className="text-sky/80 hover:text-sky">
                          {pick(locale, project.course.titleAr, project.course.titleEn)}
                        </Link>
                      </p>
                    ) : null}
                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      <Link href={`/projects/${project.slug}`} className="btn-ghost btn-sm flex-1">
                        {pick(locale, "تفاصيل المشروع", "Project details")}
                      </Link>
                      {project.linkUrl ? (
                        <a
                          href={project.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="btn-ghost btn-sm"
                        >
                          {pick(locale, "زيارة", "Visit")}
                        </a>
                      ) : null}
                    </div>
                    {isMine ? (
                      <ProjectOwnerActions
                        locale={locale}
                        project={{
                          id: project.id,
                          titleAr: project.titleAr,
                          briefAr: project.briefAr,
                          linkUrl: project.linkUrl,
                        }}
                      />
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
