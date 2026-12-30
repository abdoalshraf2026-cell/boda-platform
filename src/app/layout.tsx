import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { BottomNav } from "@/components/bottom-nav";
import { InstallApp } from "@/components/install-app";
import { ContentGuard } from "@/components/content-guard";
import { SiteFooter } from "@/components/site-footer";
import { dirFor } from "@/lib/i18n";
import { headers } from "next/headers";
import { getLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getSiteIdentity, hexToRgbTriplet } from "@/lib/site-identity";
import { assetUrl } from "@/lib/assets";
import { OG_IMAGE, SITE_URL } from "@/lib/site-url";

const googleTokens = (process.env.GOOGLE_SITE_VERIFICATION || "")
  .split(",")
  .map((token) => token.trim())
  .filter(Boolean);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BODA SOFTWARE SOLUTIONS | ابدأ رحلتك في عالم البرمجة",
    template: "%s | BODA SOFTWARE SOLUTIONS",
  },
  description:
    "منصة BODA SOFTWARE SOLUTIONS لتعليم البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي من الصفر حتى الاحتراف، بكورسات عملية ودروس منظمة ومشاريع حقيقية.",
  applicationName: "BODA SOFTWARE SOLUTIONS",
  keywords: [
    "تعلم البرمجة",
    "كورسات برمجة",
    "تطوير المواقع",
    "الذكاء الاصطناعي",
    "BODA SOFTWARE SOLUTIONS",
  ],
  openGraph: {
    title: "BODA SOFTWARE SOLUTIONS",
    description:
      "تعلم البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي من الصفر حتى الاحتراف.",
    siteName: "BODA SOFTWARE SOLUTIONS",
    type: "website",
    locale: "ar_EG",
    url: "/",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "BODA SOFTWARE SOLUTIONS" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BODA SOFTWARE SOLUTIONS",
    description:
      "تعلم البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي من الصفر حتى الاحتراف.",
    images: [OG_IMAGE],
  },
  // Search Console's HTML-tag check. GOOGLE_SITE_VERIFICATION holds one token
  // or several separated by commas; each renders as its own meta tag on every
  // page, so more than one property can be verified at once.
  ...(googleTokens.length
    ? { verification: { google: googleTokens } }
    : {}),
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: "BODA",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070D",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const user = await getCurrentUser();
  const identity = await getSiteIdentity();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const logoUrl = assetUrl(identity.logoKey);
  const brandStyle = {
    "--brand-primary-rgb": hexToRgbTriplet(identity.colorPrimary),
    "--brand-accent-rgb": hexToRgbTriplet(identity.colorAccent),
    "--brand-bg-rgb": hexToRgbTriplet(identity.colorBackground),
  } as React.CSSProperties;
  const unread = user
    ? await prisma.notification.count({ where: { userId: user.id, readAt: null } })
    : 0;

  return (
    <html lang={locale} dir={dirFor(locale)} style={brandStyle}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("boda-theme");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}',
          }}
        />
      </head>
      <body>
        <div className="code-grid-bg" aria-hidden="true" />
        <div id="boda-root" className="flex min-h-dvh flex-col">
          <SiteHeader
            locale={locale}
            logoUrl={logoUrl}
            unread={unread}
            user={user ? { id: user.id, name: user.name, role: user.role } : null}
          />
          <main className="flex-1 pb-16 md:pb-0">{children}</main>
          <InstallApp locale={locale} />
          <ContentGuard />
          <BottomNav locale={locale} loggedIn={Boolean(user)} />
          <SiteFooter locale={locale} logoUrl={logoUrl} />
        </div>
      </body>
    </html>
  );
}
