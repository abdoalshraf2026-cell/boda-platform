import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });
  }

  let courseId = "";
  try {
    const body = await request.json();
    courseId = String(body?.courseId ?? "");
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      sections: {
        orderBy: { order: "asc" },
        include: { lessons: { where: { isPublished: true }, orderBy: { order: "asc" } } },
      },
    },
  });

  if (!course || (!course.isPublished && user.role !== "ADMIN")) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  // A paid course is never opened by this endpoint: an admin unlocks it by hand.
  if ((course.priceCents ?? 0) > 0 && user.role !== "ADMIN") {
    return NextResponse.json(
      { ok: false, error: "payment_required", buyPath: `/courses/${course.slug}/buy` },
      { status: 402 }
    );
  }

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    create: { userId: user.id, courseId: course.id, status: "ACTIVE" },
    update: { status: "ACTIVE" },
  });

  const firstLesson = course.sections.flatMap((section) => section.lessons)[0];
  const redirect = firstLesson
    ? `/learn/${course.slug}/${firstLesson.id}`
    : `/courses/${course.slug}`;

  return NextResponse.json({ ok: true, redirect });
}
