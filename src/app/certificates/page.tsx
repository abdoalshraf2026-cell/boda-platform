import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { certificatesForUser } from "@/lib/certificates";
import { Badge, Card, EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "شهاداتي" };

export default async function CertificatesPage() {
  const user = await requireUser("/certificates");
  const locale = await getLocale();
  const certificates = await certificatesForUser(user.id);

  return (
    <div className="container-boda py-10">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">
          {pick(locale, "الإنجازات", "Achievements")}
        </p>
        <h1 className="mt-2 text-2xl sm:text-3xl">{pick(locale, "شهاداتي", "My certificates")}</h1>
        <p className="mt-2 text-sm text-silver/60">
          {pick(
            locale,
            "تُصدر الشهادة تلقائياً عند إكمال كل دروس الكورس واجتياز اختباره إن وُجد.",
            "A certificate is issued automatically when you finish every lesson and pass the course quiz, if there is one."
          )}
        </p>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          title={pick(locale, "لا توجد شهادات بعد", "No certificates yet")}
          text={pick(locale, "أكمل كورساً واجتز اختباره لتظهر شهادتك هنا.", "Finish a course and pass its quiz to see your certificate here.")}
          action={
            <Link href="/dashboard" className="btn-primary btn-sm">
              {pick(locale, "لوحتي", "My dashboard")}
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {certificates.map((certificate) => (
            <Card key={certificate.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base">
                    {pick(locale, certificate.courseTitleAr, certificate.courseTitleEn)}
                  </h2>
                  <p className="mt-1 text-[11px] text-silver/45">
                    {pick(locale, "صدرت في", "Issued")} {formatDate(certificate.issuedAt, locale)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-sky" dir="ltr">
                    {certificate.serial}
                  </p>
                </div>
                {certificate.score !== null ? <Badge tone="green">{certificate.score}%</Badge> : null}
              </div>
              <Link href={`/certificates/${certificate.serial}`} className="btn-ghost btn-sm mt-4 w-full">
                {pick(locale, "عرض الشهادة", "View certificate")}
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
