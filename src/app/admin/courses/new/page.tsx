import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Card } from "@/components/ui";
import { CourseSettingsForm } from "@/components/admin/course-settings-form";

export default async function NewCoursePage() {
  await requireAdmin("/admin/courses/new");
  const locale = await getLocale();
  const categories = await prisma.category.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "كورس جديد", "New course")}</h2>
          <p className="text-xs text-silver/50">
            {pick(locale, "أنشئ الكورس أولاً، ثم أضف الأقسام والدروس والفيديوهات.", "Create the course first, then add sections, lessons and videos.")}
          </p>
        </div>
        <Link href="/admin/courses" className="btn-ghost btn-sm">
          {pick(locale, "رجوع", "Back")}
        </Link>
      </div>

      <Card className="p-5 sm:p-6">
        <CourseSettingsForm mode="create" categories={categories} locale={locale} />
      </Card>
    </div>
  );
}
