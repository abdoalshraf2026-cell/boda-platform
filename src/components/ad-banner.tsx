import Link from "next/link";
import { assetUrl } from "@/lib/assets";
import { pick, type Locale } from "@/lib/i18n";

export type AdBanner = {
  id: string;
  titleAr: string;
  titleEn: string;
  imageKey: string;
  href: string;
};

function Body({ banner, locale }: { banner: AdBanner; locale: Locale }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] shadow-card">
      {banner.imageKey ? (
        <div className="bg-ink-900">
          {/* the banner image is never cropped: it sits whole inside a dark band */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assetUrl(banner.imageKey)}
            alt={pick(locale, banner.titleAr, banner.titleEn) || "BODA"}
            className="mx-auto block h-auto max-h-[160px] w-full object-contain sm:max-h-[220px]"
          />
        </div>
      ) : null}
      {banner.titleAr || banner.titleEn ? (
        <p className="px-4 py-3 text-sm font-semibold text-white">{pick(locale, banner.titleAr, banner.titleEn)}</p>
      ) : null}
    </div>
  );
}

/** Admin-managed advertising banners. Nothing renders when there are none. */
export function AdBannerStrip({ banners, locale }: { banners: AdBanner[]; locale: Locale }) {
  if (!banners.length) return null;
  return (
    <div className={banners.length === 1 ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
      {banners.map((banner) => {
        const href = banner.href.trim();
        if (!href) return <Body key={banner.id} banner={banner} locale={locale} />;
        const external = /^https?:\/\//i.test(href);
        if (external) {
          return (
            <a key={banner.id} href={href} target="_blank" rel="noopener noreferrer" className="block">
              <Body banner={banner} locale={locale} />
            </a>
          );
        }
        return (
          <Link key={banner.id} href={href} className="block">
            <Body banner={banner} locale={locale} />
          </Link>
        );
      })}
    </div>
  );
}
