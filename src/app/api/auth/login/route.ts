import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { clientIp, hit } from "@/lib/rate-limit";

const WINDOW_MS = 10 * 60 * 1000;
// Ten tries per account, and a wider cap per address so one machine cannot
// walk through a list of email addresses.
const MAX_PER_ACCOUNT = 10;
const MAX_PER_IP = 40;

export async function POST(request: Request) {
  let payload: Record<string, unknown> = {};
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const email = String(payload.email ?? "").trim().toLowerCase();
  const password = String(payload.password ?? "");
  const rawNext = typeof payload.next === "string" ? payload.next : "";
  // Only a path on this site: "//host" would leave the site entirely.
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const ip = clientIp(request);

  if (!email || !password) {
    return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
  }
  if (hit(`login:ip:${ip}`, MAX_PER_IP, WINDOW_MS) || hit(`login:account:${ip}:${email}`, MAX_PER_ACCOUNT, WINDOW_MS)) {
    return NextResponse.json({ ok: false, error: "too_many_attempts" }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ ok: false, error: "invalid_credentials" }, { status: 401 });
  }
  if (user.status !== "ACTIVE") {
    return NextResponse.json({ ok: false, error: "account_disabled" }, { status: 403 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id, { userAgent: request.headers.get("user-agent"), ip });

  return NextResponse.json({
    ok: true,
    redirect: user.role === "ADMIN" && next === "/dashboard" ? "/admin" : next,
  });
}
