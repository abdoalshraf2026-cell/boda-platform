import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card, EmptyState } from "@/components/ui";
import { AccessRequestActions } from "@/components/admin/access-request-actions";
import { priceLabel } from "@/lib/access";

export default async function AdminAccessRequestsPage() {
  await requireAdmin("/admin/requests");
  const locale = await getLocale();

  const requests = await prisma.accessRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: { select: { id: true, name: true, email: true } },
      course: { select: { id: true, slug: true, titleAr: true, titleEn: true, priceCents: true } },
    },
  });

  const pending = requests.filter((request) => request.status === "PENDING");
  const decided = requests.filter((request) => request.status !== "PENDING");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "طلبات فتح الكورسات المدفوعة", "Paid course requests")}</h2>
          <p className="mt-1 text-xs text-silver/50">
            {pick(
              locale,
              "كل طالب بيقول إنه حوّل بيظهر هنا. راجع التحويل، وبضغطة واحدة تفتحله الكورس.",
              "Every student who says they transferred appears here. Check the transfer, then unlock with one tap."
            )}
          </p>
        </div>
        <Badge tone={pending.length ? "amber" : "neutral"}>
          {pending.length} {pick(locale, "في الانتظار", "waiting")}
        </Badge>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-white/5 px-5 py-3">
          <h3 className="text-sm font-semibold text-white">{pick(locale, "في الانتظار", "Waiting")}</h3>
        </div>
        {pending.length === 0 ? (
          <div className="px-5 py-6">
            <EmptyState
              title={pick(locale, "مفيش طلبات في الانتظار", "Nothing waiting")}
              text={pick(
                locale,
                "أي طالب يبعت يقول إنه حوّل هيتظهر هنا على طول.",
                "Any student who reports a transfer shows up here right away."
              )}
            />
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {pending.map((request) => (
              <li key={request.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {request.user.name}{" "}
                      <span className="text-[11px] font-normal text-silver/45" dir="ltr">
                        {request.user.email}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-silver/60">
                      <Link href={`/courses/${request.course.slug}`} className="text-sky hover:text-white">
                        {pick(locale, request.course.titleAr, request.course.titleEn)}
                      </Link>{" "}
                      · {priceLabel(request.course, locale)} · {formatDate(request.createdAt, locale)}
                    </p>
                    <p className="mt-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs leading-6 text-silver/75">
                      {request.reference?.trim()
                        ? request.reference
                        : pick(locale, "(بعتناش رقم العملية)", "(no reference given)")}
                    </p>
                  </div>
                  <AccessRequestActions id={request.id} status={request.status} locale={locale} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-white/5 px-5 py-3">
          <h3 className="text-sm font-semibold text-white">
            {pick(locale, "تم البت فيها", "Decided")}
          </h3>
        </div>
        {decided.length === 0 ? (
          <p className="px-5 py-5 text-sm text-silver/50">
            {pick(locale, "لسه مفيش قرارات.", "No decisions yet.")}
          </p>
        ) : (
          <ul className="divide-y divide-white/5">
            {decided.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-white">
                    {request.user.name}{" "}
                    <span className="text-[11px] text-silver/45" dir="ltr">
                      {request.user.email}
                    </span>
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-silver/50">
                    {pick(locale, request.course.titleAr, request.course.titleEn)} ·{" "}
                    {request.decidedAt ? formatDate(request.decidedAt, locale) : formatDate(request.createdAt, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={request.status === "APPROVED" ? "green" : "red"}>
                    {request.status === "APPROVED"
                      ? pick(locale, "مفتوح", "Unlocked")
                      : pick(locale, "مرفوض", "Rejected")}
                  </Badge>
                  <AccessRequestActions id={request.id} status={request.status} locale={locale} compact />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
