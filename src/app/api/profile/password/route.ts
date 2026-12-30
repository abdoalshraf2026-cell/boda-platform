import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser, invalidateOtherSessions } from "@/lib/session";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/password";

export async function POST(request: Request) {
  const sessionUser = await getApiUser();
  if (!sessionUser) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const current = String(body.current ?? "");
  const next = String(body.password ?? "");
  const confirm = String(body.confirm ?? "");

  if (passwordProblem(next)) return NextResponse.json({ ok: false, error: "password_weak" }, { status: 400 });
  if (next !== confirm) return NextResponse.json({ ok: false, error: "password_mismatch" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: sessionUser.id } });
  if (!user) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  if (!(await verifyPassword(current, user.passwordHash))) {
    return NextResponse.json({ ok: false, error: "current_wrong" }, { status: 400 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  await invalidateOtherSessions(user.id);
  return NextResponse.json({ ok: true });
}
