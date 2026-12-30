import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { hashPassword, passwordProblem } from "@/lib/password";

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const token = String(body.token ?? "");
  const password = String(body.password ?? "");
  const confirm = String(body.confirm ?? "");

  if (!token) return NextResponse.json({ ok: false, error: "invalid_token" }, { status: 400 });
  if (passwordProblem(password)) return NextResponse.json({ ok: false, error: "password_weak" }, { status: 400 });
  if (password !== confirm) return NextResponse.json({ ok: false, error: "password_mismatch" }, { status: 400 });

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: createHash("sha256").update(token).digest("hex") },
  });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return NextResponse.json({ ok: false, error: "invalid_token" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: record.userId },
    data: { passwordHash: await hashPassword(password) },
  });
  await prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
  // Every existing session is invalidated after a reset.
  await prisma.session.deleteMany({ where: { userId: record.userId } });

  return NextResponse.json({ ok: true, redirect: "/login" });
}
