import "server-only";
import { prisma } from "./db";

export type SiteIdentity = {
  logoKey: string;
  colorPrimary: string;
  colorAccent: string;
  colorBackground: string;
};

export const DEFAULT_IDENTITY: SiteIdentity = {
  logoKey: "/brand/logo-512.png",
  colorPrimary: "#005BFF",
  colorAccent: "#00BFFF",
  colorBackground: "#03050A",
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export function normalizeHex(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX.test(value.trim()) ? value.trim().toUpperCase() : fallback;
}

/** "0 91 255" so Tailwind can keep its opacity modifiers: rgb(var(--x) / 0.4). */
export function hexToRgbTriplet(hex: string): string {
  const clean = normalizeHex(hex, "#000000").slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

export async function getSiteIdentity(): Promise<SiteIdentity> {
  const rows = await prisma.setting.findMany({ where: { key: { startsWith: "site." } } });
  const identity: SiteIdentity = { ...DEFAULT_IDENTITY };
  for (const row of rows) {
    const key = row.key.replace("site.", "") as keyof SiteIdentity;
    if (!(key in identity) || typeof row.value !== "string") continue;
    if (key === "logoKey") {
      identity.logoKey = row.value.trim() || DEFAULT_IDENTITY.logoKey;
    } else {
      identity[key] = normalizeHex(row.value, DEFAULT_IDENTITY[key]);
    }
  }
  return identity;
}

export async function updateSiteIdentity(patch: Partial<SiteIdentity>): Promise<SiteIdentity> {
  const current = await getSiteIdentity();
  const next: SiteIdentity = {
    logoKey: patch.logoKey !== undefined ? String(patch.logoKey).slice(0, 300).trim() || DEFAULT_IDENTITY.logoKey : current.logoKey,
    colorPrimary: patch.colorPrimary !== undefined ? normalizeHex(patch.colorPrimary, current.colorPrimary) : current.colorPrimary,
    colorAccent: patch.colorAccent !== undefined ? normalizeHex(patch.colorAccent, current.colorAccent) : current.colorAccent,
    colorBackground: patch.colorBackground !== undefined ? normalizeHex(patch.colorBackground, current.colorBackground) : current.colorBackground,
  };
  await prisma.$transaction([
    prisma.setting.upsert({ where: { key: "site.logoKey" }, create: { key: "site.logoKey", value: next.logoKey }, update: { value: next.logoKey } }),
    prisma.setting.upsert({ where: { key: "site.colorPrimary" }, create: { key: "site.colorPrimary", value: next.colorPrimary }, update: { value: next.colorPrimary } }),
    prisma.setting.upsert({ where: { key: "site.colorAccent" }, create: { key: "site.colorAccent", value: next.colorAccent }, update: { value: next.colorAccent } }),
    prisma.setting.upsert({ where: { key: "site.colorBackground" }, create: { key: "site.colorBackground", value: next.colorBackground }, update: { value: next.colorBackground } }),
  ]);
  return next;
}

export const BANNER_PLACEMENTS = [
  { key: "home", ar: "الصفحة الرئيسية", en: "Home page" },
  { key: "courses", ar: "صفحة الكورسات", en: "Courses page" },
] as const;
