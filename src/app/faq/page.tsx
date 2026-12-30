import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { Card, EmptyState, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  ...social("/faq"),
  alternates: { canonical: "/faq" },
  title: "الأسئلة الشائعة",
  description: "أجوبة عن أكثر الأسئلة شيوعاً حول الكورسات، الفيديوهات، التقدم، الشهادات والاشتراك في منصة BODA.",
};

export default async function FaqPage() {
  const locale = await getLocale();
  const faqs = await prisma.faq.findMany({ where: { isPublished: true }, orderBy: { order: "asc" } });

  return (
    <div className="container-boda max-w-3xl py-10 sm:py-14">
      <SectionHeading
        eyebrow={pick(locale, "مساعدة", "Help")}
        title={pick(locale, "الأسئلة الشائعة", "Frequently asked questions")}
        text={pick(locale, "كل ما تحتاج معرفته قبل أن تبدأ.", "Everything you need to know before you start.")}
      />

      {faqs.length === 0 ? (
        <EmptyState
          title={pick(locale, "لا توجد أسئلة منشورة بعد", "No published questions yet")}
          text={pick(locale, "أضف الأسئلة من لوحة التحكم ← الأسئلة الشائعة.", "Add questions from Admin → FAQ.")}
          action={
            <Link href="/contact" className="btn-ghost btn-sm">
              {pick(locale, "تواصل معنا", "Contact us")}
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {faqs.map((faq) => (
            <Card key={faq.id} className="overflow-hidden">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 transition hover:bg-white/[0.03]">
                  <span className="text-sm font-semibold text-white">{pick(locale, faq.questionAr, faq.questionEn)}</span>
                  <span className="text-electric-400 transition group-open:rotate-45">+</span>
                </summary>
                <p className="whitespace-pre-line border-t border-white/5 p-4 text-sm leading-7 text-silver/70">
                  {pick(locale, faq.answerAr, faq.answerEn)}
                </p>
              </details>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
