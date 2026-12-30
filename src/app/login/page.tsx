import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { BrandLogo } from "@/components/ui";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/session";
import { getSiteContent } from "@/lib/site-content";
import { assetUrl } from "@/lib/assets";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const next = params.next && params.next.startsWith("/") && !params.next.startsWith("//") ? params.next : "/dashboard";
  if (user) redirect(next);

  const locale = await getLocale();
  const content = await getSiteContent();

  return (
    <div className="tech-bg relative isolate flex min-h-[78vh] w-full items-center justify-center py-12">
      {content.loginImageKey ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={assetUrl(content.loginImageKey)}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-40"
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-ink-900/60" aria-hidden="true" />
      <div className="container-boda flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size={72} />
          <h1 className="mt-4 text-2xl">{pick(locale, "تسجيل الدخول", "Log in")}</h1>
          <p className="mt-2 text-sm text-silver/60">
            {pick(locale, "أكمل من حيث توقفت في رحلتك البرمجية.", "Pick up where you left off.")}
          </p>
        </div>
        <div className="glass p-6 sm:p-8">
          <AuthForm mode="login" locale={locale} next={next} />
        </div>
      </div>
      </div>
    </div>
  );
}
