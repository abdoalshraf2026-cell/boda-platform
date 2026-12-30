import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const item = await prisma.media.findUnique({ where: { id } });
    if (!item) return badRequest("not_found");

    // Never delete a file a course or a page still points at.
    const [course, setting] = await Promise.all([
      prisma.course.findFirst({ where: { coverKey: `/api/media-file/${id}` }, select: { id: true } }),
      prisma.setting.findFirst({ where: { value: `/api/media-file/${id}` }, select: { key: true } }),
    ]);
    if (course || setting) return badRequest("in_use");

    await prisma.media.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
