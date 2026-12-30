import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { SettingsForm } from "@/components/settings-form";

export const metadata: Metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const locale = await getLocale();
  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });

  return (
    <div className="container-boda max-w-3xl py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">{pick(locale, "حسابي", "My account")}</p>
          <h1 className="mt-1 text-2xl">{pick(locale, "الإعدادات", "Settings")}</h1>
        </div>
        <Link href="/profile" className="btn-ghost btn-sm">
          {pick(locale, "الملف الشخصي", "Profile")}
        </Link>
      </div>

      <SettingsForm
        locale={locale}
        email={user.email}
        initialLocale={profile?.locale ?? "ar"}
        notifyOnReply={profile?.notifyOnReply ?? true}
        notifyOnNewContent={profile?.notifyOnNewContent ?? true}
      />
    </div>
  );
}
