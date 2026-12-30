import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { readingPages } from "@/lib/access";

/**
 * Gated page image of a reading lesson. The pages ship with the app, but the
 * browser only gets them through this route, which checks the enrolment on
 * every request.
 */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ lessonId: string; index: string }> }
) {
  const { lessonId, index } = await ctx.params;

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      kind: true,
      pagesJson: true,
      isPreview: true,
      isPublished: true,
      course: { select: { id: true, isPublished: true } },
    },
  });
  if (!lesson || lesson.kind !== "READING" || !lesson.isPublished) {
    return new NextResponse("Not found", { status: 404 });
  }

  const pageIndex = Number.parseInt(index, 10);
  const pages = readingPages(lesson.pagesJson);
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= pages.length) {
    return new NextResponse("Not found", { status: 404 });
  }

  const user = await getApiUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  let allowed = user.role === "ADMIN";
  if (!allowed && lesson.isPreview && lesson.course.isPublished) allowed = true;
  if (!allowed) {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: lesson.course.id } },
    });
    allowed = Boolean(enrollment && enrollment.status !== "CANCELLED");
  }
  if (!allowed) return new NextResponse("Forbidden", { status: 403 });

  const key = pages[pageIndex].replace(/^\/+/, "");
  if (!key.startsWith("reading/") || key.includes("..")) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const file = await readFile(path.join(process.cwd(), "public", key));
    return new NextResponse(new Uint8Array(file), {
      status: 200,
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=300" },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
