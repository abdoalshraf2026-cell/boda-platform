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
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return badRequest("not_found");

    const data: Record<string, unknown> = {};
    const textFields: Array<[string, number]> = [
      ["titleAr", 200],
      ["titleEn", 200],
      ["track", 60],
      ["briefAr", 3000],
      ["briefEn", 3000],
      ["tools", 500],
      ["stepsAr", 20000],
      ["stepsEn", 20000],
      ["expectedAr", 2000],
      ["expectedEn", 2000],
      ["imageKey", 300],
    ];
    for (const [field, limit] of textFields) {
      if (body[field] !== undefined) data[field] = clampText(body[field], limit) || null;
    }
    if (body.difficulty !== undefined && ["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(body.difficulty)) {
      data.difficulty = body.difficulty;
    }
    if (body.order !== undefined) data.order = asInt(body.order, existing.order);
    if (body.isPublished !== undefined) data.isPublished = asBool(body.isPublished);

    const project = await prisma.project.update({ where: { id }, data });
    return NextResponse.json({ ok: true, project: { id: project.id, slug: project.slug } });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;
  try {
    const project = await prisma.project.findUnique({ where: { id } });
    if (project?.imageKey) await storage.delete(project.imageKey).catch(() => null);
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
