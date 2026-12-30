import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, serverError } from "@/lib/admin-api";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";

async function load(id: string) {
  return prisma.project.findUnique({ where: { id }, select: { id: true, authorId: true } });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });
  const { id } = await ctx.params;
  try {
    const project = await load(id);
    if (!project) return badRequest("not_found");
    const isOwner = project.authorId === user.id;
    const isAdmin = user.role === "ADMIN";
    if (!isOwner && !isAdmin) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });

    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (body.titleAr !== undefined) data.titleAr = clampText(body.titleAr, 120);
    if (body.briefAr !== undefined) data.briefAr = clampText(body.briefAr, 1200);
    if (body.imageKey !== undefined) data.imageKey = clampText(body.imageKey, 300);
    if (body.linkUrl !== undefined) {
      const raw = clampText(body.linkUrl, 400).trim();
      data.linkUrl = raw && /^https?:\/\//i.test(raw) ? raw : "";
    }
    // Only the admin can feature or unpublish someone's project.
    if (isAdmin && body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
    if (isAdmin && body.isPublished !== undefined) data.isPublished = Boolean(body.isPublished);

    const updated = await prisma.project.update({ where: { id }, data, select: { id: true, slug: true } });
    return NextResponse.json({ ok: true, project: updated });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });
  const { id } = await ctx.params;
  try {
    const project = await load(id);
    if (!project) return badRequest("not_found");
    if (project.authorId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
