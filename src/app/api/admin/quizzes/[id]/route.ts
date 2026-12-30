import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText } from "@/lib/utils";
import { notifyAllStudents, notifyCourseStudents } from "@/lib/notify";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const quiz = await prisma.quiz.findUnique({ where: { id }, include: { course: true } });
    if (!quiz) return badRequest("not_found");

    const data: Record<string, unknown> = {};
    if (body.titleAr !== undefined) data.titleAr = clampText(body.titleAr, 200) || quiz.titleAr;
    if (body.titleEn !== undefined) data.titleEn = clampText(body.titleEn, 200) || quiz.titleEn;
    if (body.passScore !== undefined) data.passScore = Math.min(100, Math.max(0, asInt(body.passScore, quiz.passScore)));
    if (body.maxAttempts !== undefined) {
      data.maxAttempts = body.maxAttempts === null || body.maxAttempts === "" ? null : Math.max(1, asInt(body.maxAttempts, 1));
    }
    if (body.isPublished !== undefined) {
      data.isPublished = asBool(body.isPublished);
      if (data.isPublished && !quiz.isPublished) {
        await notifyCourseStudents(quiz.courseId, {
          type: "QUIZ",
          titleAr: "اختبار جديد في كورس",
          titleEn: "New quiz in a course",
          bodyAr: `أضفنا اختبار "${quiz.titleAr}" إلى كورس ${quiz.course.titleAr}.`,
          bodyEn: `A quiz "${quiz.titleEn}" was added to ${quiz.course.titleEn}.`,
          href: `/courses/${quiz.course.slug}`,
        });
      }
    }

    const updated = await prisma.quiz.update({ where: { id }, data });
    return NextResponse.json({ ok: true, quiz: updated });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.quiz.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
