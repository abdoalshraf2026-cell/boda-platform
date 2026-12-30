import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { parseRange, storage } from "@/lib/storage";

/** Public assets (covers, avatars, project images). Lesson videos use /api/video/[videoId]. */
export async function GET(request: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const { key } = await ctx.params;
  const storageKey = key.map((part) => decodeURIComponent(part)).join("/");

  if (storageKey.startsWith("videos/")) {
    // Legacy local keys: keep the enrolment gate.
    const user = await getApiUser();
    if (!user) return new NextResponse("Unauthorized", { status: 401 });
    const lesson = await prisma.lesson.findFirst({
      where: { video: { storageKey } },
      include: { course: { select: { id: true, isPublished: true } } },
    });
    if (!lesson) return new NextResponse("Not found", { status: 404 });
    let allowed = user.role === "ADMIN" || (lesson.isPreview && lesson.course.isPublished);
    if (!allowed) {
      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: lesson.course.id } },
      });
      allowed = Boolean(enrollment && enrollment.status !== "CANCELLED");
    }
    if (!allowed) return new NextResponse("Forbidden", { status: 403 });
  }

  const size = await storage.size(storageKey);
  if (size === null) return new NextResponse("Not found", { status: 404 });

  const range = parseRange(request.headers.get("range"), size);
  const result = await storage.open(storageKey, range);
  if (!result) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(result.body, {
    status: result.status,
    headers: {
      ...result.headers,
      "Cache-Control": storageKey.startsWith("videos/")
        ? "private, max-age=0"
        : "public, max-age=31536000, immutable",
    },
  });
}
