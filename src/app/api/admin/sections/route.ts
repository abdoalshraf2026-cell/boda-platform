import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { clampText } from "@/lib/utils";

/** Create a section. Order is appended to the end of the course. */
export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const courseId = String(body.courseId ?? "");
    const titleAr = clampText(body.titleAr, 200);
    const titleEn = clampText(body.titleEn, 200);
    if (!courseId || (!titleAr && !titleEn)) return badRequest("missing_fields");

    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
    if (!course) return badRequest("not_found");

    const last = await prisma.courseSection.findFirst({
      where: { courseId },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const section = await prisma.courseSection.create({
      data: {
        courseId,
        titleAr: titleAr || titleEn,
        titleEn: titleEn || titleAr,
        order: (last?.order ?? -1) + 1,
      },
    });

    return NextResponse.json({ ok: true, section });
  } catch (err) {
    return serverError(err);
  }
}

/** Reorder all sections of a course. Body: { courseId, ids: string[] } */
export async function PUT(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const courseId = String(body.courseId ?? "");
    const ids: string[] = Array.isArray(body.ids) ? body.ids.map(String) : [];
    if (!courseId || !ids.length) return badRequest("missing_fields");

    const sections = await prisma.courseSection.findMany({
      where: { courseId },
      select: { id: true },
    });
    const valid = new Set(sections.map((section) => section.id));
    if (ids.some((id) => !valid.has(id)) || ids.length !== sections.length) {
      return badRequest("invalid_order");
    }

    await prisma.$transaction([
      ...ids.map((id, index) =>
        prisma.courseSection.update({ where: { id }, data: { order: -1000 - index } })
      ),
      ...ids.map((id, index) => prisma.courseSection.update({ where: { id }, data: { order: index } })),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
