import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool } from "@/lib/utils";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (body.status === "PUBLISHED" || body.status === "HIDDEN") data.status = body.status;
    if (body.pinned !== undefined) data.pinned = asBool(body.pinned);
    if (!Object.keys(data).length) return badRequest("nothing_to_update");
    const post = await prisma.post.update({ where: { id }, data });
    return NextResponse.json({ ok: true, post: { id: post.id, status: post.status, pinned: post.pinned } });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.post.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
