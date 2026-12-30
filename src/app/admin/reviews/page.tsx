import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { ReviewModeration } from "@/components/admin/review-moderation";

export default async function AdminReviewsPage() {
  await requireAdmin("/admin/reviews");
  const locale = await getLocale();
  const reviews = await prisma.review.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    select: {
      id: true,
      rating: true,
      body: true,
      status: true,
      createdAt: true,
      user: { select: { name: true } },
      course: { select: { titleAr: true, titleEn: true } },
    },
  });

  const pending = reviews.filter((review) => review.status === "PENDING").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "تقييمات الطلاب", "Student reviews")}</h2>
          <p className="text-xs text-silver/50">
            {reviews.length} {pick(locale, "تقييم", "reviews")} · {pending} {pick(locale, "بانتظار المراجعة", "waiting")}
          </p>
        </div>
        <Link href="/" className="btn-ghost btn-sm">{pick(locale, "عرض الموقع", "View site")}</Link>
      </div>

      <ReviewModeration
        locale={locale}
        items={reviews.map((review) => ({
          id: review.id,
          rating: review.rating,
          body: review.body,
          status: review.status,
          createdAt: review.createdAt.toISOString(),
          student: review.user.name,
          course: pick(locale, review.course.titleAr, review.course.titleEn),
        }))}
      />
    </div>
  );
}
