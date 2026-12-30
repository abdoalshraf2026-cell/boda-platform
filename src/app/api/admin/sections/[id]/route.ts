import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { clampText } from "@/lib/utils";
import { storage } from "@/lib/storage";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const section = await prisma.courseSection.findUnique({ where: { id } });
    if (!section) return badRequest("not_found");

    const data: Record<string, unknown> = {};
    if (body.titleAr !== undefined) data.titleAr = clampText(body.titleAr, 200) || section.titleAr;
    if (body.titleEn !== undefined) data.titleEn = clampText(body.titleEn, 200) || section.titleEn;

    const updated = await prisma.courseSection.update({ where: { id }, data });
    return NextResponse.json({ ok: true, section: updated });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const section = await prisma.courseSection.findUnique({
      where: { id },
      include: { lessons: { include: { video: true } } },
    });
    if (!section) return badRequest("not_found");

    for (const lesson of section.lessons) {
      if (lesson.video?.storageKey) await storage.delete(lesson.video.storageKey).catch(() => null);
    }
    await prisma.courseSection.delete({ where: { id } });

    // Compact the remaining orders so they stay 0..n-1.
    const remaining = await prisma.courseSection.findMany({
      where: { courseId: section.courseId },
      orderBy: { order: "asc" },
      select: { id: true },
    });
    if (remaining.length) {
      await prisma.$transaction([
        ...remaining.map((row, index) =>
          prisma.courseSection.update({ where: { id: row.id }, data: { order: -1000 - index } })
        ),
        ...remaining.map((row, index) =>
          prisma.courseSection.update({ where: { id: row.id }, data: { order: index } })
        ),
      ]);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
