import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const courseId = typeof body.courseId === "string" ? body.courseId : null;
  const lessonId = typeof body.lessonId === "string" ? body.lessonId : null;
  if (!courseId && !lessonId) return NextResponse.json({ ok: false, error: "missing_target" }, { status: 400 });

  if (courseId) {
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
    if (!course) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    const existing = await prisma.favorite.findFirst({ where: { userId: user.id, courseId } });
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ ok: true, saved: false });
    }
    await prisma.favorite.create({ data: { userId: user.id, courseId } });
    return NextResponse.json({ ok: true, saved: true });
  }

  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId! }, select: { id: true } });
  if (!lesson) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  const existing = await prisma.favorite.findFirst({ where: { userId: user.id, lessonId } });
  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true, saved: false });
  }
  await prisma.favorite.create({ data: { userId: user.id, lessonId } });
  return NextResponse.json({ ok: true, saved: true });
}
