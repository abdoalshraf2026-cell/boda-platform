import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText } from "@/lib/utils";

export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    const body = await request.json();
    const courseId = String(body.courseId ?? "");
    const titleAr = clampText(body.titleAr, 200);
    const titleEn = clampText(body.titleEn, 200);
    if (!courseId || (!titleAr && !titleEn)) return badRequest("missing_fields");

    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
    if (!course) return badRequest("not_found");

    const quiz = await prisma.quiz.create({
      data: {
        courseId,
        titleAr: titleAr || titleEn,
        titleEn: titleEn || titleAr,
        passScore: Math.min(100, Math.max(0, asInt(body.passScore, 70))),
        maxAttempts: body.maxAttempts ? Math.max(1, asInt(body.maxAttempts, 1)) : null,
        isPublished: asBool(body.isPublished),
      },
    });
    return NextResponse.json({ ok: true, quiz });
  } catch (err) {
    return serverError(err);
  }
}
