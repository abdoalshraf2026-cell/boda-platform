import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { maybeIssueCertificate } from "@/lib/certificates";
import { awardPoints } from "@/lib/points";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;

  let answers: Record<string, string> = {};
  try {
    const body = await request.json();
    if (body && typeof body.answers === "object" && body.answers) answers = body.answers;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      course: { select: { id: true, slug: true, titleAr: true, titleEn: true, isPublished: true } },
      questions: { include: { options: true }, orderBy: { order: "asc" } },
    },
  });
  if (!quiz || !quiz.isPublished) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  if (user.role !== "ADMIN") {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: quiz.courseId } },
    });
    if (!enrollment || enrollment.status === "CANCELLED") {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }
  }

  if (quiz.maxAttempts) {
    const attempts = await prisma.quizResult.count({ where: { quizId: id, userId: user.id } });
    if (attempts >= quiz.maxAttempts) {
      return NextResponse.json({ ok: false, error: "attempts_exhausted", attempts }, { status: 409 });
    }
  }

  let score = 0;
  let totalPoints = 0;
  const details = quiz.questions.map((question) => {
    totalPoints += question.points;
    const selected = answers[question.id] ?? null;
    const correctOption = question.options.find((option) => option.isCorrect) ?? null;
    const isCorrect = Boolean(selected && correctOption && selected === correctOption.id);
    if (isCorrect) score += question.points;
    return {
      questionId: question.id,
      selectedOptionId: selected,
      correctOptionId: correctOption?.id ?? null,
      correct: isCorrect,
    };
  });

  const percent = totalPoints ? Math.round((score / totalPoints) * 100) : 0;
  const passed = percent >= quiz.passScore;

  const result = await prisma.quizResult.create({
    data: {
      quizId: id,
      userId: user.id,
      score,
      totalPoints,
      passed,
      answers: JSON.stringify(answers),
    },
  });

  let certificate = null;
  if (passed) {
    certificate = await maybeIssueCertificate(user.id, quiz.courseId);
    await awardPoints(user.id, "QUIZ", id);
  }

  return NextResponse.json({
    ok: true,
    resultId: result.id,
    score,
    totalPoints,
    percent,
    passed,
    passScore: quiz.passScore,
    details,
    certificateSerial: certificate?.serial ?? null,
  });
}
