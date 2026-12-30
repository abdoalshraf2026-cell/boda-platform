import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { FaqManager } from "@/components/admin/faq-manager";

export default async function AdminFaqPage() {
  await requireAdmin("/admin/faq");
  const locale = await getLocale();
  const faqs = await prisma.faq.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "الأسئلة الشائعة", "FAQ")}</h2>
          <p className="text-xs text-silver/50">
            {faqs.length} {pick(locale, "سؤال", "questions")}
          </p>
        </div>
        <Link href="/faq" className="btn-ghost btn-sm">
          {pick(locale, "عرض الصفحة", "View page")}
        </Link>
      </div>

      <FaqManager
        locale={locale}
        faqs={faqs.map((faq) => ({
          id: faq.id,
          questionAr: faq.questionAr,
          questionEn: faq.questionEn,
          answerAr: faq.answerAr,
          answerEn: faq.answerEn,
          order: faq.order,
          isPublished: faq.isPublished,
        }))}
      />
    </div>
  );
}
