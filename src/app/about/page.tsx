import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import Link from "next/link";
import { BrandLogo, Badge } from "@/components/ui";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";

export const metadata: Metadata = {
  ...social("/about"),
  alternates: { canonical: "/about" },
  title: "من نحن | Boda Software Solutions",
  description:
    "Boda Software Solutions هي منصة تقنية وتعليمية تهدف إلى نشر المعرفة البرمجية وتطوير المهارات الرقمية من خلال محتوى تعليمي منظم.",
};

export default async function AboutPage() {
  const locale = await getLocale();

  return (
    <div className="container-boda py-10 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col items-center text-center">
          <BrandLogo size={96} />
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.24em] text-sky">
            {pick(locale, "من نحن", "About us")}
          </p>
          <h1 className="mt-2 text-2xl leading-tight sm:text-4xl">من نحن | Boda Software Solutions</h1>
        </div>

        <div className="card mt-10 p-6 sm:p-8">
          <p className="text-sm leading-8 text-silver/75 sm:text-base sm:leading-9">
            {pick(
              locale,
              "Boda Software Solutions هي منصة تقنية وتعليمية تهدف إلى نشر المعرفة البرمجية وتطوير المهارات الرقمية، من خلال تقديم محتوى تعليمي منظم في مجالات البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي. نسعى إلى مساعدة المبتدئين والمحترفين على اكتساب المهارات العملية وبناء مشاريعهم التقنية وتحويل أفكارهم إلى منتجات رقمية حقيقية.",
              "Boda Software Solutions is a technology and education platform that spreads programming knowledge and builds digital skills through organised content in programming, web and app development and artificial intelligence. We help beginners and professionals gain practical skills, build real projects and turn their ideas into working digital products."
            )}
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="card p-6">
            <Badge tone="blue">{pick(locale, "الرؤية", "Vision")}</Badge>
            <p className="mt-3 text-sm leading-8 text-silver/75">
              {pick(
                locale,
                "أن نصبح منصة عربية متميزة في تعليم البرمجة وصناعة جيل جديد من المبدعين والمطورين.",
                "To become a leading Arabic platform for programming education and to build a new generation of creators and developers."
              )}
            </p>
          </div>
          <div className="card p-6">
            <Badge tone="sky">{pick(locale, "الرسالة", "Mission")}</Badge>
            <p className="mt-3 text-sm leading-8 text-silver/75">
              {pick(locale, "تبسيط التكنولوجيا وجعل تعلم البرمجة متاحاً للجميع.", "To simplify technology and make learning programming available to everyone.")}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-electric/25 bg-electric/[0.07] p-6 text-center">
          <p className="font-display text-lg font-bold text-white">Code • Develop • Innovate</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/courses" className="btn-primary btn-sm">
              {pick(locale, "استكشف الكورسات", "Explore courses")}
            </Link>
            <Link href="/contact" className="btn-ghost btn-sm">
              {pick(locale, "تواصل معنا", "Contact us")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
