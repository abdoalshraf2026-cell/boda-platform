import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText, slugify } from "@/lib/utils";
import { notifyAllStudents } from "@/lib/notify";

async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base);
  let candidate = root;
  let counter = 1;
  for (;;) {
    const clash = await prisma.project.findFirst({
      where: { slug: candidate, ...(excludeId ? { id: { not: excludeId } } : {}) },
      select: { id: true },
    });
    if (!clash) return candidate;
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

    const isPublished = asBool(body.isPublished);
    const project = await prisma.project.create({
      data: {
        slug: await uniqueSlug(titleEn || titleAr),
        titleAr: titleAr || titleEn,
        titleEn: titleEn || titleAr,
        track: clampText(body.track, 60) || "web",
        briefAr: clampText(body.briefAr, 3000),
        briefEn: clampText(body.briefEn, 3000),
        tools: clampText(body.tools, 500),
        stepsAr: clampText(body.stepsAr, 20000),
        stepsEn: clampText(body.stepsEn, 20000),
        difficulty: ["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(body.difficulty) ? body.difficulty : "BEGINNER",
        imageKey: clampText(body.imageKey, 300) || null,
        expectedAr: clampText(body.expectedAr, 2000) || null,
        expectedEn: clampText(body.expectedEn, 2000) || null,
        order: asInt(body.order, 0),
        isPublished,
        isDemo: asBool(body.isDemo),
      },
    });

    if (isPublished) {
      await notifyAllStudents({
        type: "PROJECT",
        titleAr: "مشروع جديد على المنصة",
        titleEn: "New project published",
        bodyAr: project.titleAr,
        bodyEn: project.titleEn,
        href: `/projects/${project.slug}`,
      });
    }

    return NextResponse.json({ ok: true, project: { id: project.id, slug: project.slug } });
  } catch (err) {
    return serverError(err);
  }
}
