import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Card, EmptyState } from "@/components/ui";
import { MarkAllRead } from "@/components/notifications-actions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "الإشعارات" };

export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  const locale = await getLocale();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unread = notifications.filter((item) => !item.readAt).length;

  return (
    <div className="container-boda max-w-3xl py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">{pick(locale, "الإشعارات", "Notifications")}</h1>
          <p className="mt-1 text-xs text-silver/50">
            {unread > 0
              ? pick(locale, `${unread} غير مقروء`, `${unread} unread`)
              : pick(locale, "كل الإشعارات مقروءة", "All caught up")}
          </p>
        </div>
        {unread > 0 ? <MarkAllRead locale={locale} /> : null}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title={pick(locale, "لا توجد إشعارات", "No notifications")}
          text={pick(locale, "ستصلك هنا إشعارات الكورسات والدروس والردود والشهادات.", "Course, lesson, reply and certificate updates arrive here.")}
        />
      ) : (
        <div className="space-y-2">
          {notifications.map((item) => (
            <Card
              key={item.id}
              className={cn("p-4", !item.readAt && "border-electric/40 bg-electric/[0.06]")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {item.href ? (
                      <Link href={item.href} className="hover:text-sky">
                        {pick(locale, item.titleAr, item.titleEn)}
                      </Link>
                    ) : (
                      pick(locale, item.titleAr, item.titleEn)
                    )}
                  </p>
                  {item.bodyAr || item.bodyEn ? (
                    <p className="mt-1 text-xs leading-6 text-silver/60">{pick(locale, item.bodyAr ?? "", item.bodyEn ?? "")}</p>
                  ) : null}
                  <p className="mt-1 text-[10px] text-silver/35">{formatDate(item.createdAt, locale)}</p>
                </div>
                {!item.readAt ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-electric" /> : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
