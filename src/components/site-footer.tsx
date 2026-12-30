import Link from "next/link";
import { BrandLogo, TelegramIcon } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";

export function SiteFooter({ locale, logoUrl }: { locale: Locale; logoUrl?: string }) {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t border-white/5 bg-ink-900/60">
      <div className="container-boda grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3">
            <BrandLogo size={44} src={logoUrl} />
            <div>
              <p className="font-display text-base font-extrabold text-white">BODA SOFTWARE SOLUTIONS</p>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-sky/80">
                Code Your Ideas · Build Your Future
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-7 text-silver/60">
            {pick(
              locale,
              "منصة تعليمية تقنية تقدم محتوى منظم في البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي.",
              "A technical learning platform with organised content in programming, web, mobile and AI."
            )}
          </p>
        </div>

        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-silver/45">
            {pick(locale, "المنصة", "Platform")}
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/courses" className="link-quiet">
                {pick(locale, "الكورسات", "Courses")}
              </Link>
            </li>
            <li>
              <Link href="/login" className="link-quiet">
                {pick(locale, "تسجيل الدخول", "Log in")}
              </Link>
            </li>
            <li>
              <Link href="/signup" className="link-quiet">
                {pick(locale, "إنشاء حساب", "Sign up")}
              </Link>
            </li>
            <li>
              <Link href="/projects" className="link-quiet">
                {pick(locale, "المشاريع", "Projects")}
              </Link>
            </li>
            <li>
              <Link href="/community" className="link-quiet">
                {pick(locale, "المجتمع", "Community")}
              </Link>
            </li>
            <li>
              <Link href="/announcements" className="link-quiet">
                {pick(locale, "الإعلانات", "Announcements")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-silver/45">
            {pick(locale, "تواصل", "Contact")}
          </p>
          <a
            href="https://t.me/Abdo_ai22"
            target="_blank"
            rel="noreferrer noopener"
            className="link-quiet inline-flex items-center gap-2 text-sm"
          >
            <TelegramIcon />
            @Abdo_ai22
          </a>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link href="/about" className="link-quiet">
                {pick(locale, "من نحن", "About")}
              </Link>
            </li>
            <li>
              <Link href="/faq" className="link-quiet">
                {pick(locale, "الأسئلة الشائعة", "FAQ")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="link-quiet">
                {pick(locale, "تواصل معنا", "Contact")}
              </Link>
            </li>
            <li>
              <Link href="/certificates" className="link-quiet">
                {pick(locale, "شهاداتي", "My certificates")}
              </Link>
            </li>
          </ul>
          <p className="mt-3 text-xs text-silver/40">Code • Develop • Innovate</p>
        </div>
      </div>
      <div className="border-t border-white/5">
        <div className="container-boda flex flex-col items-center justify-between gap-2 py-5 text-xs text-silver/40 sm:flex-row">
          <p>© {year} BODA SOFTWARE SOLUTIONS</p>
          <p>{pick(locale, "كل الحقوق محفوظة", "All rights reserved")}</p>
        </div>
      </div>
    </footer>
  );
}
