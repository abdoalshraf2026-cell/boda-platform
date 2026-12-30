import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText, slugify } from "@/lib/utils";

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base);
  let candidate = root;
  let counter = 1;
  for (;;) {
    const found = await prisma.course.findFirst({
      where: { slug: candidate, ...(excludeId ? { id: { not: excludeId } } : {}) },
      select: { id: true },
    });
    if (!found) return candidate;
    counter += 1;
    candidate = `${root}-${counter}`;
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const titleAr = clampText(body.titleAr, 200);
    const titleEn = clampText(body.titleEn, 200);
    if (!titleAr && !titleEn) return badRequest("title_required");

    const slug = await uniqueSlug(titleEn || titleAr);
    const isPublished = asBool(body.isPublished);

    const course = await prisma.course.create({
      data: {
        slug,
        titleAr: titleAr || titleEn,
        titleEn: titleEn || titleAr,
        summaryAr: clampText(body.summaryAr, 400) || null,
        summaryEn: clampText(body.summaryEn, 400) || null,
        descriptionAr: clampText(body.descriptionAr, 20000) || null,
        descriptionEn: clampText(body.descriptionEn, 20000) || null,
        categoryId: body.categoryId ? String(body.categoryId) : null,
        instructorName: clampText(body.instructorName, 120) || "BODA SOFTWARE SOLUTIONS",
        instructorTitle: clampText(body.instructorTitle, 160) || null,
        instructorBio: clampText(body.instructorBio, 2000) || null,
        level: ["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(body.level) ? body.level : "BEGINNER",
        coverKey: clampText(body.coverKey, 300) || null,
        priceCents: Math.max(0, asInt(body.priceCents, 0)),
        payWallet: clampText(body.payWallet, 40) || null,
        payTelegram: clampText(body.payTelegram, 80) || null,
        durationMinutes: Math.max(0, asInt(body.durationMinutes, 0)),
        certificateEnabled: body.certificateEnabled === undefined ? true : asBool(body.certificateEnabled),
        passScore: Math.min(100, Math.max(0, asInt(body.passScore, 70))),
        isPublished,
        publishedAt: isPublished ? new Date() : null,
      },
    });

    return NextResponse.json({ ok: true, course: { id: course.id, slug: course.slug } });
  } catch (err) {
    return serverError(err);
  }
}
