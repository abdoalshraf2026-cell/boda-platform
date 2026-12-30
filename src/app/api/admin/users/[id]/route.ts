import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return badRequest("not_found");
    if (target.id === user.id && (body.status === "DISABLED" || body.role === "STUDENT")) {
      return badRequest("cannot_lock_self");
    }

    const data: Record<string, unknown> = {};
    if (body.status === "ACTIVE" || body.status === "DISABLED") data.status = body.status;
    if (body.role === "ADMIN" || body.role === "STUDENT") data.role = body.role;

    const updated = await prisma.user.update({ where: { id }, data });
    if (data.status === "DISABLED") {
      await prisma.session.deleteMany({ where: { userId: id } });
    }
    return NextResponse.json({ ok: true, user: { id: updated.id, role: updated.role, status: updated.status } });
  } catch (err) {
    return serverError(err);
  }
}
