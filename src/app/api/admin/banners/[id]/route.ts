import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { clampText } from "@/lib/utils";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const existing = await prisma.banner.findUnique({ where: { id } });
    if (!existing) return badRequest("not_found");

    const data: Record<string, unknown> = {};
    if (body.titleAr !== undefined) data.titleAr = clampText(body.titleAr, 160);
    if (body.titleEn !== undefined) data.titleEn = clampText(body.titleEn, 160);
    if (body.imageKey !== undefined) data.imageKey = clampText(body.imageKey, 300);
    if (body.href !== undefined) data.href = clampText(body.href, 400);
    if (body.active !== undefined) data.active = Boolean(body.active);
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0;
    if (body.move === "up" || body.move === "down") {
      const siblings = await prisma.banner.findMany({ where: { placement: existing.placement }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
      const index = siblings.findIndex((item) => item.id === id);
      const target = body.move === "up" ? index - 1 : index + 1;
      if (index >= 0 && target >= 0 && target < siblings.length) {
        await prisma.$transaction(
          siblings.map((item, position) => {
            let next = position;
            if (position === index) next = target;
            if (position === target) next = index;
            return prisma.banner.update({ where: { id: item.id }, data: { sortOrder: next } });
          })
        );
      }
      const banners = await prisma.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });
      return NextResponse.json({ ok: true, banners });
    }

    await prisma.banner.update({ where: { id }, data });
    const banners = await prisma.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });
    return NextResponse.json({ ok: true, banners });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    await prisma.banner.delete({ where: { id } }).catch(() => null);
    const banners = await prisma.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });
    return NextResponse.json({ ok: true, banners });
  } catch (err) {
    return serverError(err);
  }
}
