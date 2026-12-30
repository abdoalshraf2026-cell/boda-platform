import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let id: string | null = null;
  try {
    const body = await request.json();
    id = typeof body.id === "string" ? body.id : null;
  } catch {
    id = null;
  }

  if (id) {
    await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { readAt: new Date() } });
  } else {
    await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  }
  return NextResponse.json({ ok: true });
}
