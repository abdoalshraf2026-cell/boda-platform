import "server-only";
import { cookies } from "next/headers";
import type { Locale } from "./i18n";

export const LOCALE_COOKIE = "boda_locale";

export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  return jar.get(LOCALE_COOKIE)?.value === "en" ? "en" : "ar";
}
