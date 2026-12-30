import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asInt, clampText } from "@/lib/utils";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;

  try {
    const body = await request.json();
    const quiz = await prisma.quiz.findUnique({ where: { id }, select: { id: true } });
    if (!quiz) return badRequest("not_found");

    const promptAr = clampText(body.promptAr, 500);
    const promptEn = clampText(body.promptEn, 500);
    if (!promptAr && !promptEn) return badRequest("missing_prompt");

    const rawOptions: Array<{ textAr?: string; textEn?: string; isCorrect?: boolean }> = Array.isArray(body.options)
      ? body.options
      : [];
    const options = rawOptions
      .map((option) => ({
        textAr: clampText(option.textAr, 300),
        textEn: clampText(option.textEn, 300),
        isCorrect: option.isCorrect === true,
      }))
      .filter((option) => option.textAr || option.textEn);

    if (options.length < 2) return badRequest("need_two_options");
    if (!options.some((option) => option.isCorrect)) return badRequest("need_correct_answer");
    if (options.filter((option) => option.isCorrect).length > 1) return badRequest("one_correct_answer");

    const last = await prisma.question.findFirst({
      where: { quizId: id },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const question = await prisma.question.create({
      data: {
        quizId: id,
        promptAr: promptAr || promptEn,
        promptEn: promptEn || promptAr,
        points: Math.max(1, asInt(body.points, 1)),
        order: (last?.order ?? -1) + 1,
        options: {
          create: options.map((option, index) => ({
            textAr: option.textAr || option.textEn,
            textEn: option.textEn || option.textAr,
            isCorrect: option.isCorrect,
            order: index,
          })),
        },
      },
      include: { options: true },
    });

    return NextResponse.json({ ok: true, question });
  } catch (err) {
    return serverError(err);
  }
}
