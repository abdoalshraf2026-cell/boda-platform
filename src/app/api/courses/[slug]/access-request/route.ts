import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { notifyUsers } from "@/lib/notify";
import { isPaidCourse } from "@/lib/access";
import { clampText } from "@/lib/utils";

/**
 * A student says "I transferred the money". This only records the claim and
 * tells the admins; it never unlocks anything. The unlock is an admin action.
 */
export async function POST(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  const { slug } = await ctx.params;
  const course = await prisma.course.findUnique({
    where: { slug },
    select: { id: true, slug: true, titleAr: true, titleEn: true, isPublished: true, priceCents: true },
  });
  if (!course || !course.isPublished) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }
  if (!isPaidCourse(course)) {
    return NextResponse.json({ ok: false, error: "free_course" }, { status: 400 });
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (enrollment && enrollment.status !== "CANCELLED") {
    return NextResponse.json({ ok: true, alreadyEnrolled: true });
  }

  let reference = "";
  try {
    const body = await request.json();
    reference = clampText(body?.reference, 1000);
  } catch {
    reference = "";
  }

  const accessRequest = await prisma.accessRequest.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    create: {
      userId: user.id,
      courseId: course.id,
      status: "PENDING",
      reference: reference || null,
    },
    update: {
      status: "PENDING",
      reference: reference || null,
      decidedAt: null,
      decidedById: null,
      adminNote: null,
    },
  });

  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  await notifyUsers(
    admins.map((admin) => ({
      userId: admin.id,
      type: "ACCESS_REQUEST",
      titleAr: "طلب فتح كورس مدفوع",
      titleEn: "Paid course request",
      bodyAr: `${user.name} (${user.email}) بيقول إنه حوّل لـ«${course.titleAr}». راجع التحويل وافتحه من طلبات الفتح.`,
      bodyEn: `${user.name} (${user.email}) says they transferred for "${course.titleEn}".`,
      href: "/admin/requests",
    }))
  );

  return NextResponse.json({ ok: true, status: accessRequest.status });
}
