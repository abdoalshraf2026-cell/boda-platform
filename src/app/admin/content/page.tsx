import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { Card } from "@/components/ui";
import { getSiteContent } from "@/lib/site-content";
import { ContentForm } from "@/components/admin/content-form";

export default async function AdminContentPage() {
  await requireAdmin("/admin/content");
  const locale = await getLocale();
  const content = await getSiteContent();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "الصفحة الرئيسية", "Home page")}</h2>
          <p className="text-xs text-silver/50">
            {pick(locale, "عدّل نصوص الهيرو والأزرار والصورة. تُحفظ في قاعدة البيانات.", "Edit the hero text, buttons and image. Saved in the database.")}
          </p>
        </div>
        <Link href="/" className="btn-ghost btn-sm">
          {pick(locale, "عرض الصفحة", "View page")}
        </Link>
      </div>

      <Card className="p-5 sm:p-6">
        <ContentForm locale={locale} initial={content} />
      </Card>
    </div>
  );
}
