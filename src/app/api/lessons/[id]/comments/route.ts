import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";
import { notifyReply } from "@/lib/notify";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const text = clampText(body.body, 3000);
  const parentId = typeof body.parentId === "string" && body.parentId ? body.parentId : null;
  if (text.length < 2) return NextResponse.json({ ok: false, error: "body_short" }, { status: 400 });

  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: { course: { select: { id: true, isPublished: true, slug: true, titleAr: true, titleEn: true } } },
  });
  if (!lesson) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  if (user.role !== "ADMIN") {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: lesson.courseId } },
    });
    if (!enrollment) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  let parent = null;
  if (parentId) {
    parent = await prisma.lessonComment.findUnique({
      where: { id: parentId },
      select: { id: true, userId: true, lessonId: true },
    });
    if (!parent || parent.lessonId !== id) {
      return NextResponse.json({ ok: false, error: "invalid_parent" }, { status: 400 });
    }
  }

  const comment = await prisma.lessonComment.create({ data: { lessonId: id, userId: user.id, body: text, parentId } });

  if (parent && parent.userId !== user.id) {
    await notifyReply(parent.userId, {
      type: "LESSON_REPLY",
      titleAr: "رد جديد على سؤالك في درس",
      titleEn: "New reply to your lesson question",
      bodyAr: `${user.name} رد على سؤالك في درس "${lesson.titleAr}".`,
      bodyEn: `${user.name} replied to your question in "${lesson.titleEn}".`,
      href: `/learn/${lesson.course.slug}/${lesson.id}`,
    });
  }

  return NextResponse.json({ ok: true, comment: { id: comment.id } });
}
