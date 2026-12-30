import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { Card } from "@/components/ui";
import { prisma } from "@/lib/db";
import { getSiteIdentity } from "@/lib/site-identity";
import { IdentityForm } from "@/components/admin/identity-form";
import { BannerManager } from "@/components/admin/banner-manager";

export default async function AdminAppearancePage() {
  await requireAdmin("/admin/appearance");
  const locale = await getLocale();
  const identity = await getSiteIdentity();
  const banners = await prisma.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">{pick(locale, "الهوية والإعلانات", "Identity and banners")}</h2>
          <p className="text-xs text-silver/50">
            {pick(locale, "الشعار، ألوان الموقع، والبانرات الإعلانية.", "The logo, the site colours and the advertising banners.")}
          </p>
        </div>
        <Link href="/" className="btn-ghost btn-sm">{pick(locale, "عرض الموقع", "View site")}</Link>
      </div>

      <Card className="p-5 sm:p-6">
        <IdentityForm locale={locale} initial={identity} />
      </Card>

      <Card className="p-5 sm:p-6">
        <BannerManager locale={locale} initial={banners} />
      </Card>
    </div>
  );
}
