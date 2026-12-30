import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi, serverError } from "@/lib/admin-api";
import { storage } from "@/lib/storage";

/** Deletes every course flagged as demo content, together with its files. */
export async function DELETE() {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const courses = await prisma.course.findMany({
      where: { isDemo: true },
      include: { lessons: { include: { video: true } } },
    });

    for (const course of courses) {
      for (const lesson of course.lessons) {
        if (lesson.video?.storageKey) await storage.delete(lesson.video.storageKey).catch(() => null);
      }
      if (course.coverKey) await storage.delete(course.coverKey).catch(() => null);
    }

    const result = await prisma.course.deleteMany({ where: { isDemo: true } });
    await prisma.project.deleteMany({ where: { isDemo: true } });

    return NextResponse.json({ ok: true, deleted: result.count });
  } catch (err) {
    return serverError(err);
  }
}
