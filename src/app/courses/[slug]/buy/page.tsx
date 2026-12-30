import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BuyFlow } from "@/components/buy-flow";
import { Badge, Card } from "@/components/ui";
import { getAccessRequest, isPaidCourse, payTelegramOf, payWalletOf, priceLabel } from "@/lib/access";
import { getCourseBySlug, getEnrollment } from "@/lib/courses";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function BuyCoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course || !course.isPublished) notFound();

  const locale = await getLocale();
  const user = await requireUser(`/courses/${slug}/buy`);

  if (!isPaidCourse(course)) redirect(`/courses/${slug}`);

  const enrollment = await getEnrollment(user.id, course.id);
  const firstLesson = course.sections.flatMap((section) => section.lessons)[0];
  if (enrollment && enrollment.status !== "CANCELLED") {
    redirect(firstLesson ? `/learn/${slug}/${firstLesson.id}` : `/courses/${slug}`);
  }

  const request = await getAccessRequest(user.id, course.id);

  return (
    <div className="container-boda max-w-3xl py-8 sm:py-12">
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-silver/45">
        <Link href="/courses" className="hover:text-white">
          {pick(locale, "الكورسات", "Courses")}
        </Link>
        <span>/</span>
        <Link href={`/courses/${course.slug}`} className="hover:text-white">
          {pick(locale, course.titleAr, course.titleEn)}
        </Link>
        <span>/</span>
        <span className="text-silver/70">{pick(locale, "الاشتراك", "Enrolment")}</span>
      </nav>

      <Card className="p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Badge tone="amber">{pick(locale, "كورس مدفوع", "Paid course")}</Badge>
            <h1 className="mt-3 text-xl leading-8 sm:text-2xl">
              {pick(locale, course.titleAr, course.titleEn)}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-silver/60">
              {pick(
                locale,
                "الدفع تحويل على المحفظة، والفتح بإيدنا بعد ما نتأكد من التحويل. مش تلقائي.",
                "Payment is a wallet transfer, and we unlock the course by hand after checking it. Not automatic."
              )}
            </p>
          </div>
          <div className="text-end">
            <p className="text-[11px] text-silver/45">{pick(locale, "السعر", "Price")}</p>
            <p className="font-display text-3xl font-bold text-white">{priceLabel(course, locale)}</p>
          </div>
        </div>

        <BuyFlow
          courseSlug={course.slug}
          priceLabel={priceLabel(course, locale)}
          wallet={payWalletOf(course)}
          telegram={payTelegramOf(course)}
          locale={locale}
          initialStatus={request?.status ?? null}
          initialReference={request?.reference ?? ""}
        />
      </Card>
    </div>
  );
}
