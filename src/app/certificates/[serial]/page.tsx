import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCertificateBySerial } from "@/lib/certificates";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { PrintButton } from "@/components/print-button";
import { getSiteIdentity } from "@/lib/site-identity";
import { assetUrl } from "@/lib/assets";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ serial: string }>;
}): Promise<Metadata> {
  const { serial } = await params;
  const certificate = await getCertificateBySerial(serial);
  return {
    title: certificate ? `شهادة ${certificate.courseTitleAr}` : "شهادة غير موجودة",
    robots: { index: false, follow: false },
  };
}

export default async function CertificatePage({ params }: { params: Promise<{ serial: string }> }) {
  const { serial } = await params;
  const certificate = await getCertificateBySerial(serial);
  if (!certificate) notFound();
  const locale = await getLocale();

  return (
    <div className="container-boda py-8">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl">{pick(locale, "شهادة إتمام", "Certificate of completion")}</h1>
          <p className="text-xs text-silver/50">
            {pick(locale, "رقم الشهادة", "Certificate number")}: <span dir="ltr">{certificate.serial}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintButton locale={locale} />
          <Link href="/certificates" className="btn-ghost btn-sm">
            {pick(locale, "كل شهاداتي", "All my certificates")}
          </Link>
        </div>
      </div>

      <div className="cert-sheet mx-auto w-full max-w-[1000px] overflow-hidden rounded-2xl border border-white/15 bg-[#F7F9FC] text-[#0B1220] shadow-card print:rounded-none print:border-0 print:shadow-none">
        <div className="relative p-8 sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(8,123,255,0.10),transparent_70%)]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#087BFF] via-[#00BFFF] to-[#087BFF]" />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetUrl((await getSiteIdentity()).logoKey)} alt="BODA SOFTWARE SOLUTIONS" width={64} height={64} className="h-16 w-16 rounded-full" />
              <div>
                <p className="font-display text-lg font-extrabold tracking-wide text-[#05070D]">BODA SOFTWARE SOLUTIONS</p>
                <p className="text-[10px] font-bold tracking-[0.24em] text-[#087BFF]">CODE · DEVELOP · INNOVATE</p>
              </div>
            </div>
            <div className="text-end">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748B]">
                {pick(locale, "رقم الشهادة", "Certificate no.")}
              </p>
              <p className="font-mono text-sm font-semibold text-[#05070D]" dir="ltr">
                {certificate.serial}
              </p>
            </div>
          </div>

          <div className="relative mt-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-[#087BFF]">
              {pick(locale, "شهادة إتمام", "Certificate of completion")}
            </p>
            <p className="mt-6 text-sm text-[#475569]">{pick(locale, "تشهد المنصة بأن", "This certifies that")}</p>
            <p className="mt-3 font-display text-3xl font-extrabold text-[#05070D] sm:text-4xl">{certificate.userName}</p>
            <p className="mt-4 text-sm text-[#475569]">
              {pick(locale, "أكمل بنجاح كورس", "has successfully completed the course")}
            </p>
            <p className="mx-auto mt-2 max-w-2xl font-display text-xl font-bold leading-9 text-[#0B1220] sm:text-2xl">
              {pick(locale, certificate.courseTitleAr, certificate.courseTitleEn)}
            </p>
            {certificate.score !== null ? (
              <p className="mt-3 text-xs text-[#64748B]">
                {pick(locale, `نتيجة الاختبار: ${certificate.score}%`, `Quiz score: ${certificate.score}%`)}
              </p>
            ) : null}
          </div>

          <div className="relative mt-10 flex flex-col items-center justify-between gap-6 border-t border-[#CBD5E1] pt-6 sm:flex-row">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748B]">
                {pick(locale, "تاريخ الإصدار", "Issued on")}
              </p>
              <p className="text-sm font-semibold text-[#05070D]">{formatDate(certificate.issuedAt, locale)}</p>
            </div>
            <div className="text-center">
              <p className="font-display text-lg font-bold italic text-[#0B1220]">BODA</p>
              <p className="mt-1 border-t border-[#CBD5E1] pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#64748B]">
                {pick(locale, "الفريق التقني والعلمي", "Technical & academic team")}
              </p>
            </div>
            <div className="text-end">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748B]">
                {pick(locale, "التحقق", "Verify")}
              </p>
              <p className="font-mono text-[11px] text-[#087BFF]" dir="ltr">
                /certificates/{certificate.serial}
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="no-print mx-auto mt-4 max-w-[1000px] text-center text-[11px] leading-6 text-silver/45">
        {pick(
          locale,
          "اضغط «تحميل PDF / طباعة» ثم اختر «حفظ كـ PDF» من نافذة الطباعة. الشهادة بمقاس A4 أفقي.",
          "Press “Download PDF / print”, then choose “Save as PDF” in the print dialog. The sheet is A4 landscape."
        )}
      </p>
    </div>
  );
}
