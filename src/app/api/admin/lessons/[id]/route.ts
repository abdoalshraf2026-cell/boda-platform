import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText } from "@/lib/utils";
import { storage } from "@/lib/storage";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const lesson = await prisma.lesson.findUnique({ where: { id } });
    if (!lesson) return badRequest("not_found");

    const data: Record<string, unknown> = {};
    if (body.titleAr !== undefined) data.titleAr = clampText(body.titleAr, 200) || lesson.titleAr;
    if (body.titleEn !== undefined) data.titleEn = clampText(body.titleEn, 200) || lesson.titleEn;
    if (body.descriptionAr !== undefined) data.descriptionAr = clampText(body.descriptionAr, 5000) || null;
    if (body.descriptionEn !== undefined) data.descriptionEn = clampText(body.descriptionEn, 5000) || null;
    if (body.durationSeconds !== undefined)
      data.durationSeconds = Math.max(0, asInt(body.durationSeconds, lesson.durationSeconds));
    if (body.isPublished !== undefined) data.isPublished = asBool(body.isPublished);
    if (body.isPreview !== undefined) data.isPreview = asBool(body.isPreview);

    const updated = await prisma.lesson.update({ where: { id }, data });
    return NextResponse.json({ ok: true, lesson: updated });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const lesson = await prisma.lesson.findUnique({ where: { id }, include: { video: true } });
    if (!lesson) return badRequest("not_found");

    if (lesson.video?.storageKey) {
      await storage.delete(lesson.video.storageKey).catch(() => null);
    }
    if (lesson.videoId) {
      await prisma.lesson.update({ where: { id }, data: { videoId: null } });
      await prisma.video.delete({ where: { id: lesson.videoId } }).catch(() => null);
    }
    await prisma.lesson.delete({ where: { id } });

    const remaining = await prisma.lesson.findMany({
      where: { sectionId: lesson.sectionId },
      orderBy: { order: "asc" },
      select: { id: true },
    });
    if (remaining.length) {
      await prisma.$transaction([
        ...remaining.map((row, index) =>
          prisma.lesson.update({ where: { id: row.id }, data: { order: -1000 - index } })
        ),
        ...remaining.map((row, index) => prisma.lesson.update({ where: { id: row.id }, data: { order: index } })),
      ]);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
