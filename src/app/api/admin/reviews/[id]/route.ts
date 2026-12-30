import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";

const STATUSES = ["PENDING", "APPROVED", "HIDDEN"];

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const status = String(body.status || "").toUpperCase();
    if (!STATUSES.includes(status)) return badRequest("bad_status");
    const review = await prisma.review.update({ where: { id }, data: { status } });
    return NextResponse.json({ ok: true, review });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.review.delete({ where: { id } }).catch(() => null);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
