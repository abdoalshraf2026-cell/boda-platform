import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import { formatDate, pick } from "@/lib/i18n";
import { Badge, Card, EmptyState, SectionHeading } from "@/components/ui";
import { assetUrl } from "@/lib/assets";

export const metadata: Metadata = {
  ...social("/announcements"),
  alternates: { canonical: "/announcements" },
  title: "الإعلانات والأخبار",
  description: "أحدث إعلانات وأخبار منصة BODA SOFTWARE SOLUTIONS للطلاب.",
};

export default async function AnnouncementsPage() {
  const locale = await getLocale();
  const items = await prisma.announcement.findMany({
    where: { isPublished: true, OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] },
    orderBy: [{ isPinned: "desc" }, { publishAt: "desc" }, { createdAt: "desc" }],
    take: 50,
  });

  return (
    <div className="container-boda max-w-3xl py-10 sm:py-14">
      <SectionHeading
        eyebrow={pick(locale, "أخبار", "News")}
        title={pick(locale, "الإعلانات والأخبار", "Announcements & news")}
        text={pick(locale, "كل جديد على المنصة يظهر هنا.", "Everything new on the platform appears here.")}
      />

      {items.length === 0 ? (
        <EmptyState
          title={pick(locale, "لا إعلانات بعد", "No announcements yet")}
          text={pick(locale, "ستظهر هنا أخبار الكورسات والمشاريع الجديدة.", "Course and project news will appear here.")}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              {item.imageKey ? (
                <div className="bg-ink-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(item.imageKey)} alt="" className="mx-auto block h-auto max-h-[260px] w-full object-contain" />
                </div>
              ) : null}
              <div className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                {item.isPinned ? <Badge tone="amber">{pick(locale, "مهم", "Important")}</Badge> : null}
                <p className="text-[11px] text-silver/40">{formatDate(item.publishAt ?? item.createdAt, locale)}</p>
              </div>
              <h2 className="mt-1 text-base">{pick(locale, item.titleAr, item.titleEn)}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-silver/70">
                {pick(locale, item.bodyAr, item.bodyEn)}
              </p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
