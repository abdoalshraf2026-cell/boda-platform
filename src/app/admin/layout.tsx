import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { BrandLogo } from "@/components/ui";
import { AdminTabs } from "@/components/admin/admin-tabs";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const locale = await getLocale();

  return (
    <div className="container-boda py-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandLogo size={40} />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky">
              {pick(locale, "لوحة التحكم", "Admin")}
            </p>
            <h1 className="text-lg leading-tight sm:text-xl">BODA SOFTWARE SOLUTIONS</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/" className="btn-ghost btn-sm">
            {pick(locale, "الموقع", "View site")}
          </Link>
          <span className="hidden text-xs text-silver/50 sm:inline">
            {user.name} · {user.email}
          </span>
        </div>
      </div>

      <AdminTabs locale={locale} />

      <div className="mt-6">{children}</div>
    </div>
  );
}
