/**
 * The one place the site's own address is decided. Vercel sets its own
 * variables on every deployment; NEXT_PUBLIC_SITE_URL wins when it is set so a
 * custom domain can be pointed at without a code change.
 */
function clean(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().replace(/\/$/, "");
  if (!trimmed) return null;
  return trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
}

export const SITE_URL =
  clean(process.env.NEXT_PUBLIC_SITE_URL) ||
  clean(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  clean(process.env.VERCEL_URL) ||
  "https://boda-platform.vercel.app";

/** The site's own cover art, re-encoded as a 1200x630 JPEG at /og/site. */
export const OG_IMAGE = "/og/site";

export const SITE_NAME = "BODA SOFTWARE SOLUTIONS";

/**
 * Open Graph + Twitter tags for one page. Pages that define openGraph replace
 * the layout's, so each one carries the image and its own URL.
 */
export function social(path: string, title?: string, description?: string) {
  return {
    openGraph: {
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      url: path,
      siteName: SITE_NAME,
      locale: "ar_EG",
      type: "website" as const,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image" as const,
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      images: [OG_IMAGE],
    },
  };
}
