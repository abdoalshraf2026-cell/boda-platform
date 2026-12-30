import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { LOCALE_COOKIE } from "@/lib/locale";

export async function POST(request: Request) {
  let locale = "ar";
  try {
    const body = await request.json();
    locale = body?.locale === "en" ? "en" : "ar";
  } catch {
    locale = "ar";
  }
  const jar = await cookies();
  jar.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return NextResponse.json({ ok: true, locale });
}
