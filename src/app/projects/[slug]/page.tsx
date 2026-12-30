import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card } from "@/components/ui";
import { assetUrl } from "@/lib/assets";
import { OG_IMAGE } from "@/lib/site-url";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await prisma.project.findUnique({ where: { slug } });
  if (!project) return { title: "المشروع غير موجود" };
  const description = project.briefAr?.slice(0, 155) ?? undefined;
  const image = project.imageKey ? assetUrl(project.imageKey) : OG_IMAGE;
  return {
    title: project.titleAr,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      title: project.titleAr,
      description,
      type: "article",
      url: `/projects/${project.slug}`,
      images: [{ url: image, width: 1200, height: 630, alt: project.titleAr }],
    },
    twitter: { card: "summary_large_image", title: project.titleAr, description, images: [image] },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const project = await prisma.project.findUnique({
    where: { slug },
    include: { author: { select: { name: true } }, course: { select: { titleAr: true, titleEn: true, slug: true } } },
  });
  if (!project || !project.isPublished) notFound();

  const steps = pick(locale, project.stepsAr, project.stepsEn)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="container-boda py-10">
      <nav className="mb-5 flex items-center gap-2 text-xs text-silver/45">
        <Link href="/projects" className="hover:text-white">
          {pick(locale, "المشاريع", "Projects")}
        </Link>
        <span>/</span>
        <span className="text-silver/70">{pick(locale, project.titleAr, project.titleEn)}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <Badge tone="sky">{project.track}</Badge>
            <Badge tone="blue">{project.difficulty}</Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl">{pick(locale, project.titleAr, project.titleEn)}</h1>
          {project.author ? (
            <p className="mt-2 text-xs text-silver/50">
              {pick(locale, "بواسطة", "By")} {project.author.name}
              {project.course ? (
                <>
                  {" · "}
                  <Link href={`/courses/${project.course.slug}`} className="text-sky/80 hover:text-sky">
                    {pick(locale, project.course.titleAr, project.course.titleEn)}
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}
          <p className="prose-boda mt-4">{pick(locale, project.briefAr, project.briefEn)}</p>

          <Card className="mt-6 p-5">
            <h2 className="mb-3 text-lg">{pick(locale, "خطوات التنفيذ", "Steps")}</h2>
            <ol className="space-y-3">
              {steps.map((step, index) => (
                <li key={index} className="flex gap-3 text-sm leading-7 text-silver/75">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-electric/15 text-[11px] font-bold text-electric-400">
                    {index + 1}
                  </span>
                  <span>{step.replace(/^[-*]\s*/, "")}</span>
                </li>
              ))}
            </ol>
          </Card>

          {pick(locale, project.expectedAr ?? "", project.expectedEn ?? "") ? (
            <Card className="mt-4 p-5">
              <h2 className="mb-2 text-lg">{pick(locale, "النتيجة المتوقعة", "Expected result")}</h2>
              <p className="prose-boda">{pick(locale, project.expectedAr ?? "", project.expectedEn ?? "")}</p>
            </Card>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24">
          <Card className="overflow-hidden">
            <div className="aspect-video bg-ink-800">
              {project.imageKey ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={assetUrl(project.imageKey)} alt={pick(locale, project.titleAr, project.titleEn)} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center font-mono text-2xl text-white/20">{"{ }"}</div>
              )}
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold text-silver/50">{pick(locale, "الأدوات المستخدمة", "Tools")}</p>
              <p className="mt-1 text-sm text-white">{project.tools}</p>
              {project.linkUrl ? (
                <a href={project.linkUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-primary btn-sm mt-4 w-full">
                  {pick(locale, "شوف المشروع", "See the project")}
                </a>
              ) : null}
              <Link href="/courses" className={`btn-ghost btn-sm w-full ${project.linkUrl ? "mt-2" : "mt-4"}`}>
                {pick(locale, "تعلّم الأدوات أولاً", "Learn the tools first")}
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
