import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi, serverError } from "@/lib/admin-api";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const status = body.status === "HIDDEN" ? "HIDDEN" : "PUBLISHED";
    const comment = await prisma.lessonComment.update({ where: { id }, data: { status } });
    return NextResponse.json({ ok: true, comment: { id: comment.id, status: comment.status } });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.lessonComment.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
