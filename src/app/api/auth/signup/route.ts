import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, passwordProblem } from "@/lib/password";
import { createSession } from "@/lib/session";
import { isEmail } from "@/lib/utils";
import { clientIp, hit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  // Signup is the expensive one: every attempt runs a scrypt hash.
  if (hit(`signup:ip:${clientIp(request)}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "too_many_attempts" }, { status: 429 });
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const name = String(payload.name ?? "").trim();
  const email = String(payload.email ?? "").trim().toLowerCase();
  const password = String(payload.password ?? "");
  const confirm = String(payload.confirm ?? "");

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ ok: false, error: "name_invalid" }, { status: 400 });
  }
  if (!isEmail(email)) {
    return NextResponse.json({ ok: false, error: "email_invalid" }, { status: 400 });
  }
  if (passwordProblem(password)) {
    return NextResponse.json({ ok: false, error: "password_weak" }, { status: 400 });
  }
  if (password !== confirm) {
    return NextResponse.json({ ok: false, error: "password_mismatch" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ ok: false, error: "email_taken" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      role: "STUDENT",
      status: "ACTIVE",
      profile: { create: {} },
    },
  });

  await createSession(user.id, {
    userAgent: request.headers.get("user-agent"),
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ ok: true, redirect: "/dashboard" });
}
