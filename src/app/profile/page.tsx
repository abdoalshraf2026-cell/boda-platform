import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { ProfileForm } from "@/components/profile-form";

export const metadata: Metadata = { title: "الملف الشخصي" };

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const locale = await getLocale();
  const record = await prisma.user.findUnique({
    where: { id: user.id },
    include: { profile: true },
  });
  if (!record) return null;

  return (
    <div className="container-boda max-w-3xl py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">{pick(locale, "حسابي", "My account")}</p>
          <h1 className="mt-1 text-2xl">{pick(locale, "الملف الشخصي", "Profile")}</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/settings" className="btn-ghost btn-sm">
            {pick(locale, "الإعدادات", "Settings")}
          </Link>
          <Link href="/dashboard" className="btn-ghost btn-sm">
            {pick(locale, "لوحتي", "Dashboard")}
          </Link>
        </div>
      </div>

      <ProfileForm
        locale={locale}
        initial={{
          name: record.name,
          email: record.email,
          headline: record.profile?.headline ?? "",
          bio: record.profile?.bio ?? "",
          phone: record.profile?.phone ?? "",
          telegram: record.profile?.telegram ?? "",
          country: record.profile?.country ?? "",
          avatarKey: record.avatarKey,
        }}
      />
    </div>
  );
}
