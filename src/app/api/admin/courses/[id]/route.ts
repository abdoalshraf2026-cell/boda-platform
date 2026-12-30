import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText, slugify } from "@/lib/utils";
import { storage } from "@/lib/storage";

async function uniqueSlug(base: string, excludeId: string): Promise<string> {
  const root = slugify(base);
  let candidate = root;
  let counter = 1;
  for (;;) {
    const found = await prisma.course.findFirst({
      where: { slug: candidate, id: { not: excludeId } },
      select: { id: true },
    });
    if (!found) return candidate;
    counter += 1;
    candidate = `${root}-${counter}`;
  }
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

    const data: Record<string, unknown> = {};

    if (body.titleAr !== undefined) data.titleAr = clampText(body.titleAr, 200) || existing.titleAr;
    if (body.titleEn !== undefined) data.titleEn = clampText(body.titleEn, 200) || existing.titleEn;
    if (body.slug !== undefined && clampText(body.slug, 120)) {
      data.slug = await uniqueSlug(clampText(body.slug, 120), id);
    }
    if (body.summaryAr !== undefined) data.summaryAr = clampText(body.summaryAr, 400) || null;
    if (body.summaryEn !== undefined) data.summaryEn = clampText(body.summaryEn, 400) || null;
    if (body.descriptionAr !== undefined) data.descriptionAr = clampText(body.descriptionAr, 20000) || null;
    if (body.descriptionEn !== undefined) data.descriptionEn = clampText(body.descriptionEn, 20000) || null;
    if (body.categoryId !== undefined) data.categoryId = body.categoryId ? String(body.categoryId) : null;
    if (body.instructorName !== undefined)
      data.instructorName = clampText(body.instructorName, 120) || "BODA SOFTWARE SOLUTIONS";
    if (body.instructorTitle !== undefined) data.instructorTitle = clampText(body.instructorTitle, 160) || null;
    if (body.instructorBio !== undefined) data.instructorBio = clampText(body.instructorBio, 2000) || null;
    if (body.level !== undefined && ["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(body.level)) {
      data.level = body.level;
    }
    if (body.coverKey !== undefined) data.coverKey = clampText(body.coverKey, 300) || null;
    if (body.priceCents !== undefined) data.priceCents = Math.max(0, asInt(body.priceCents, 0));
    if (body.payWallet !== undefined) data.payWallet = clampText(body.payWallet, 40) || null;
    if (body.payTelegram !== undefined) data.payTelegram = clampText(body.payTelegram, 80) || null;
    if (body.durationMinutes !== undefined) data.durationMinutes = Math.max(0, asInt(body.durationMinutes, 0));
    if (body.certificateEnabled !== undefined) data.certificateEnabled = asBool(body.certificateEnabled);
    if (body.passScore !== undefined) data.passScore = Math.min(100, Math.max(0, asInt(body.passScore, 70)));
    if (body.isPublished !== undefined) {
      const published = asBool(body.isPublished);
      data.isPublished = published;
      data.publishedAt = published ? existing.publishedAt ?? new Date() : null;
    }
    if (body.isDemo !== undefined) data.isDemo = asBool(body.isDemo);

    const course = await prisma.course.update({ where: { id }, data });
    return NextResponse.json({ ok: true, course: { id: course.id, slug: course.slug, isPublished: course.isPublished } });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const course = await prisma.course.findUnique({
      where: { id },
      include: { lessons: { include: { video: true } } },
    });
    if (!course) return badRequest("not_found");

    for (const lesson of course.lessons) {
      if (lesson.video?.storageKey) {
        await storage.delete(lesson.video.storageKey).catch(() => null);
      }
    }
    if (course.coverKey) await storage.delete(course.coverKey).catch(() => null);

    await prisma.course.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
