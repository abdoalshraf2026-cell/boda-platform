import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let payload: { lessonId?: string; body?: string } = {};
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const lessonId = String(payload.lessonId ?? "");
  const body = String(payload.body ?? "").slice(0, 8000);
  if (!lessonId) return NextResponse.json({ ok: false, error: "missing_lesson" }, { status: 400 });

  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { id: true } });
  if (!lesson) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  if (!body.trim()) {
    await prisma.note.deleteMany({ where: { userId: user.id, lessonId } });
    return NextResponse.json({ ok: true, note: null });
  }

  const note = await prisma.note.upsert({
    where: { userId_lessonId: { userId: user.id, lessonId } },
    create: { userId: user.id, lessonId, body },
    update: { body },
  });

  return NextResponse.json({ ok: true, note: { id: note.id, body: note.body, updatedAt: note.updatedAt } });
}
