import Link from "next/link";

export const metadata = {
  title: "غير متصل",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="container-boda flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">BODA</p>
      <h1 className="mt-3 text-2xl sm:text-3xl">مفيش اتصال بالإنترنت</h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-silver/60">
        الصفحة اللي بتفتحها مش محفوظة على جهازك. رجّع النت وجرب تاني، والصفحات اللي زرتها قبل كده هتفتح من غير نت.
      </p>
      <Link href="/" className="btn-primary btn-sm mt-6">
        الرئيسية
      </Link>
    </div>
  );
}
