import type { Metadata } from "next";
import Link from "next/link";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { BrandLogo } from "@/components/ui";
import { ResetForm } from "@/components/reset-form";
import { getSiteIdentity } from "@/lib/site-identity";
import { assetUrl } from "@/lib/assets";

export const metadata: Metadata = { title: "تعيين كلمة المرور", robots: { index: false, follow: false } };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: createHash("sha256").update(token).digest("hex") },
    include: { user: { select: { email: true } } },
  });
  const valid = Boolean(record && !record.usedAt && record.expiresAt.getTime() > Date.now());

  return (
    <div className="container-boda flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size={72} src={assetUrl((await getSiteIdentity()).logoKey)} />
          <h1 className="mt-4 text-2xl">{pick(locale, "تعيين كلمة مرور جديدة", "Set a new password")}</h1>
          {valid && record ? (
            <p className="mt-2 text-sm text-silver/60" dir="ltr">
              {record.user.email}
            </p>
          ) : null}
        </div>

        <div className="card p-6 sm:p-8">
          {valid ? (
            <ResetForm token={token} locale={locale} />
          ) : (
            <div className="space-y-4 text-center">
              <p className="text-sm text-red-300">
                {pick(locale, "هذا الرابط غير صالح أو انتهت صلاحيته.", "This link is invalid or has expired.")}
              </p>
              <Link href="/login" className="btn-ghost btn-sm">
                {pick(locale, "رجوع لتسجيل الدخول", "Back to log in")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
