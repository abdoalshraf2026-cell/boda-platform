import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { ProjectManager } from "@/components/admin/project-manager";

export default async function AdminProjectsPage() {
  await requireAdmin("/admin/projects");
  const locale = await getLocale();

  const projects = await prisma.project.findMany({
    orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { createdAt: "desc" }],
    include: { author: { select: { name: true, email: true } } },
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg">{pick(locale, "المشاريع", "Projects")}</h2>
        <p className="text-xs text-silver/50">
          {projects.length} {pick(locale, "مشروع", "projects")} ·{" "}
          {projects.filter((project) => project.isPublished).length} {pick(locale, "منشور", "published")}
        </p>
      </div>

      <ProjectManager
        locale={locale}
        projects={projects.map((project) => ({
          id: project.id,
          slug: project.slug,
          titleAr: project.titleAr,
          titleEn: project.titleEn,
          track: project.track,
          briefAr: project.briefAr,
          briefEn: project.briefEn,
          tools: project.tools,
          stepsAr: project.stepsAr,
          stepsEn: project.stepsEn,
          difficulty: project.difficulty,
          expectedAr: project.expectedAr ?? "",
          expectedEn: project.expectedEn ?? "",
          imageKey: project.imageKey,
          order: project.order,
          isPublished: project.isPublished,
          isFeatured: project.isFeatured,
          authorName: project.author?.name ?? "",
        }))}
      />
    </div>
  );
}
