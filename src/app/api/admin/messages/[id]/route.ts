import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi, serverError } from "@/lib/admin-api";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const handled = body.handled === true;
    const message = await prisma.contactMessage.update({ where: { id }, data: { handled } });
    return NextResponse.json({ ok: true, message: { id: message.id, handled: message.handled } });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.contactMessage.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
