import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool } from "@/lib/utils";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;
  const { id } = await ctx.params;

  try {
    const body = await request.json();
    const path = await prisma.learningPath.findUnique({ where: { id } });
    if (!path) return badRequest("not_found");

    if (body.isVisible !== undefined) {
      const next = asBool(body.isVisible);
      if (next) {
        const count = await prisma.learningPathCourse.count({ where: { pathId: id } });
        if (count === 0) return badRequest("empty_path");
      }
      await prisma.learningPath.update({ where: { id }, data: { isVisible: next } });
    }

    if (body.coverKey !== undefined) {
      const raw = String(body.coverKey ?? "").trim().slice(0, 300);
      await prisma.learningPath.update({ where: { id }, data: { coverKey: raw || null } });
    }

    if (body.addCourseId) {
      const courseId = String(body.addCourseId);
      const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
      if (!course) return badRequest("course_not_found");
      const last = await prisma.learningPathCourse.findFirst({
        where: { pathId: id },
        orderBy: { order: "desc" },
        select: { order: true },
      });
      await prisma.learningPathCourse.upsert({
        where: { pathId_courseId: { pathId: id, courseId } },
        create: { pathId: id, courseId, order: (last?.order ?? -1) + 1 },
        update: {},
      });
    }

    if (body.removeCourseId) {
      await prisma.learningPathCourse.deleteMany({
        where: { pathId: id, courseId: String(body.removeCourseId) },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
