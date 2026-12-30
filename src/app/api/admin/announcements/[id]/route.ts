import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, clampText } from "@/lib/utils";
import { notifyAllStudents } from "@/lib/notify";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) return badRequest("not_found");

    const data: Record<string, unknown> = {};
    if (body.titleAr !== undefined) data.titleAr = clampText(body.titleAr, 200) || existing.titleAr;
    if (body.titleEn !== undefined) data.titleEn = clampText(body.titleEn, 200) || existing.titleEn;
    if (body.bodyAr !== undefined) data.bodyAr = clampText(body.bodyAr, 4000) || existing.bodyAr;
    if (body.bodyEn !== undefined) data.bodyEn = clampText(body.bodyEn, 4000) || existing.bodyEn;
    if (body.imageKey !== undefined) data.imageKey = clampText(body.imageKey, 300);
    if (body.isPinned !== undefined) data.isPinned = asBool(body.isPinned);
    if (typeof body.publishAt === "string" && body.publishAt.trim()) {
      const when = new Date(body.publishAt.trim());
      if (Number.isNaN(when.getTime())) return badRequest("bad_publish_at");
      data.publishAt = when;
    }
    if (body.isPublished !== undefined) {
      const published = asBool(body.isPublished);
      data.isPublished = published;
      if (published && !existing.isPublished) {
        await notifyAllStudents({
          type: "ANNOUNCEMENT",
          titleAr: existing.titleAr,
          titleEn: existing.titleEn,
          bodyAr: existing.bodyAr,
          bodyEn: existing.bodyEn,
          href: "/announcements",
        });
      }
    }

    const announcement = await prisma.announcement.update({ where: { id }, data });
    return NextResponse.json({ ok: true, announcement });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.announcement.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
