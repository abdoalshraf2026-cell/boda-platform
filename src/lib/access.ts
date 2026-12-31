import "server-only";
import { prisma } from "./db";
import { pick, type Locale } from "./i18n";

/**
 * Paid-course helpers. A course is paid when priceCents > 0. Money never moves
 * through the platform: the student transfers to the wallet, sends the
 * reference on Telegram, and an admin unlocks the course by hand.
 */
/**
 * Wallet shown when a course has no wallet of its own. The number lives in the
 * deployment environment (PAY_WALLET) so it is not readable in the repo.
 */
const FALLBACK_PAY_WALLET = (process.env.PAY_WALLET ?? "").trim();

export const DEFAULT_PAY_WALLET = FALLBACK_PAY_WALLET;
export const DEFAULT_PAY_TELEGRAM = "Abdo_ai22";

type Priced = { priceCents?: number | null };

export function isPaidCourse(course: Priced): boolean {
  return (course.priceCents ?? 0) > 0;
}

export function formatEgp(cents: number, locale: Locale = "ar"): string {
  const pounds = Math.round((cents || 0) / 100);
  const text = Number.isInteger(pounds) ? String(pounds) : pounds.toFixed(2);
  return locale === "ar" ? `${text} ج.م` : `EGP ${text}`;
}

export function priceLabel(course: Priced, locale: Locale): string {
  return isPaidCourse(course) ? formatEgp(course.priceCents ?? 0, locale) : pick(locale, "مجاني", "Free");
}

export function payWalletOf(course: { payWallet?: string | null }): string {
  const value = (course.payWallet ?? "").trim();
  return value || DEFAULT_PAY_WALLET;
}

export function payTelegramOf(course: { payTelegram?: string | null }): string {
  return (course.payTelegram ?? "").trim().replace(/^@+/, "") || DEFAULT_PAY_TELEGRAM;
}

export function telegramUrl(handle: string): string {
  return `https://t.me/${handle.replace(/^@+/, "")}`;
}

export async function getAccessRequest(userId: string, courseId: string) {
  return prisma.accessRequest.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
}

/** Lessons of a reading lesson, parsed from the stored JSON. */
export function readingPages(pagesJson: string | null | undefined): string[] {
  if (!pagesJson) return [];
  try {
    const parsed = JSON.parse(pagesJson);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}
