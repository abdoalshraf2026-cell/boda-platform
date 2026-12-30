import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText } from "@/lib/utils";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const existing = await prisma.faq.findUnique({ where: { id } });
    if (!existing) return badRequest("not_found");

    const data: Record<string, unknown> = {};
    if (body.questionAr !== undefined) data.questionAr = clampText(body.questionAr, 400) || existing.questionAr;
    if (body.questionEn !== undefined) data.questionEn = clampText(body.questionEn, 400) || existing.questionEn;
    if (body.answerAr !== undefined) data.answerAr = clampText(body.answerAr, 4000) || existing.answerAr;
    if (body.answerEn !== undefined) data.answerEn = clampText(body.answerEn, 4000) || existing.answerEn;
    if (body.order !== undefined) data.order = asInt(body.order, existing.order);
    if (body.isPublished !== undefined) data.isPublished = asBool(body.isPublished);

    const faq = await prisma.faq.update({ where: { id }, data });
    return NextResponse.json({ ok: true, faq });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.faq.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
