import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { AnnouncementManager } from "@/components/admin/announcement-manager";

export default async function AdminAnnouncementsPage() {
  await requireAdmin("/admin/announcements");
  const locale = await getLocale();
  const items = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 50 });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "الإعلانات والأخبار", "Announcements & news")}</h2>
          <p className="text-xs text-silver/50">
            {items.length} {pick(locale, "إعلان", "items")} ·{" "}
            {items.filter((item) => item.isPublished).length} {pick(locale, "منشور", "published")}
          </p>
        </div>
        <Link href="/announcements" className="btn-ghost btn-sm">
          {pick(locale, "عرض الصفحة", "View page")}
        </Link>
      </div>

      <AnnouncementManager
        locale={locale}
        items={items.map((item) => ({
          id: item.id,
          titleAr: item.titleAr,
          titleEn: item.titleEn,
          bodyAr: item.bodyAr,
          bodyEn: item.bodyEn,
          isPublished: item.isPublished,
          imageKey: item.imageKey,
          isPinned: item.isPinned,
          publishAt: item.publishAt ? item.publishAt.toISOString() : null,
          createdAt: item.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
