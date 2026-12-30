import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import { Card, TelegramIcon } from "@/components/ui";
import { ContactForm } from "@/components/contact-form";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";

export const metadata: Metadata = {
  ...social("/contact"),
  alternates: { canonical: "/contact" },
  title: "تواصل معنا",
  description: "تواصل مع الفريق التقني والعلمي في BODA SOFTWARE SOLUTIONS عبر تيليجرام أو نموذج التواصل.",
};

export default async function ContactPage() {
  const locale = await getLocale();

  return (
    <div className="container-boda py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">{pick(locale, "تواصل", "Contact")}</p>
        <h1 className="mt-2 text-2xl sm:text-3xl">{pick(locale, "تواصل مع الفريق", "Talk to the team")}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-silver/65">
          {pick(
            locale,
            "فريق BODA التقني والعلمي جاهز لمساعدتك في أي سؤال عن الكورسات أو المحتوى أو الشهادات.",
            "The BODA technical and academic team is ready to help with any question about courses, content or certificates."
          )}
        </p>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <Card className="p-6">
            <p className="text-xs font-semibold text-silver/50">{pick(locale, "الاسم", "Contact")}</p>
            <p className="mt-1 text-lg text-white">{pick(locale, "الفريق التقني والعلمي", "Technical & academic team")}</p>

            <p className="mt-5 text-xs font-semibold text-silver/50">Telegram</p>
            <a
              href="https://t.me/Abdo_ai22"
              target="_blank"
              rel="noreferrer noopener"
              className="mt-1 inline-flex items-center gap-2 font-mono text-sm text-sky hover:text-white"
              dir="ltr"
            >
              @Abdo_ai22
            </a>

            <a
              href="https://t.me/Abdo_ai22"
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary mt-6 w-full"
            >
              <TelegramIcon />
              {pick(locale, "تواصل مع الفريق العلمي", "Contact the academic team")}
            </a>

            <p className="mt-4 text-[11px] leading-6 text-silver/40">
              {pick(
                locale,
                "الزر يفتح محادثة تيليجرام مباشرة. أو استخدم النموذج المجاور وسيصلنا في نفس اليوم.",
                "The button opens a Telegram chat directly. Or use the form and it reaches us the same day."
              )}
            </p>
          </Card>

          <Card className="p-6">
            <h2 className="mb-4 text-base">{pick(locale, "نموذج التواصل", "Contact form")}</h2>
            <ContactForm locale={locale} />
          </Card>
        </div>
      </div>
    </div>
  );
}
