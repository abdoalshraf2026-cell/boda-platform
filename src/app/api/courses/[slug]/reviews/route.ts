import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, serverError } from "@/lib/admin-api";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";

/** A student rates a course they are enrolled in. Every review waits for the admin. */
export async function POST(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });
  const { slug } = await ctx.params;

  try {
    const course = await prisma.course.findUnique({ where: { slug }, select: { id: true } });
    if (!course) return badRequest("not_found");

    const enrollment = await prisma.enrollment.findFirst({
      where: { userId: user.id, courseId: course.id, status: { not: "CANCELLED" } },
      select: { id: true },
    });
    if (!enrollment) return NextResponse.json({ ok: false, error: "not_enrolled" }, { status: 403 });

    const body = await request.json();
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 0)));
    if (!rating) return badRequest("rating_required");
    const text = clampText(body.body ?? "", 1200);

    const review = await prisma.review.upsert({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      create: { userId: user.id, courseId: course.id, rating, body: text, status: "PENDING" },
      update: { rating, body: text, status: "PENDING" },
      select: { id: true, rating: true, body: true, status: true },
    });
    return NextResponse.json({ ok: true, review });
  } catch (err) {
    return serverError(err);
  }
}
