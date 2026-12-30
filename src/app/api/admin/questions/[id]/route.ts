import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const question = await prisma.question.findUnique({ where: { id }, select: { quizId: true } });
    if (!question) return badRequest("not_found");
    await prisma.question.delete({ where: { id } });

    const rest = await prisma.question.findMany({
      where: { quizId: question.quizId },
      orderBy: { order: "asc" },
      select: { id: true },
    });
    await prisma.$transaction(
      rest.map((row, index) => prisma.question.update({ where: { id: row.id }, data: { order: index } }))
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
