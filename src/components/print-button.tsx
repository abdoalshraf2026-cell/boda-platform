"use client";

import { pick, type Locale } from "@/lib/i18n";

export function PrintButton({ locale }: { locale: Locale }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary no-print">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M6 14h12v7H6z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {pick(locale, "تحميل PDF / طباعة", "Download PDF / print")}
    </button>
  );
}
