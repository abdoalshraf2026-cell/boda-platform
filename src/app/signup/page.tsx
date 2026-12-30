import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { BrandLogo } from "@/components/ui";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/session";
import { getSiteIdentity } from "@/lib/site-identity";
import { assetUrl } from "@/lib/assets";

export const metadata: Metadata = { title: "إنشاء حساب" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const next = params.next && params.next.startsWith("/") && !params.next.startsWith("//") ? params.next : "/dashboard";
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const locale = await getLocale();

  return (
    <div className="container-boda flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size={72} src={assetUrl((await getSiteIdentity()).logoKey)} />
          <h1 className="mt-4 text-2xl">{pick(locale, "إنشاء حساب جديد", "Create your account")}</h1>
          <p className="mt-2 text-sm text-silver/60">
            {pick(
              locale,
              "حساب واحد يفتح لك كل الكورسات والمشاريع والشهادات.",
              "One account unlocks courses, projects and certificates."
            )}
          </p>
        </div>
        <div className="card p-6 sm:p-8">
          <AuthForm mode="signup" locale={locale} next={next} />
        </div>
      </div>
    </div>
  );
}
