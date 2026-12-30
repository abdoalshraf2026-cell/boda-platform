import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText } from "@/lib/utils";

export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    const body = await request.json();
    const questionAr = clampText(body.questionAr, 400);
    const questionEn = clampText(body.questionEn, 400);
    const answerAr = clampText(body.answerAr, 4000);
    const answerEn = clampText(body.answerEn, 4000);
    if (!questionAr && !questionEn) return badRequest("question_required");
    if (!answerAr && !answerEn) return badRequest("answer_required");

    const last = await prisma.faq.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
    const faq = await prisma.faq.create({
      data: {
        questionAr: questionAr || questionEn,
        questionEn: questionEn || questionAr,
        answerAr: answerAr || answerEn,
        answerEn: answerEn || answerAr,
        order: asInt(body.order, (last?.order ?? -1) + 1),
        isPublished: body.isPublished === undefined ? true : asBool(body.isPublished),
      },
    });
    return NextResponse.json({ ok: true, faq });
  } catch (err) {
    return serverError(err);
  }
}
