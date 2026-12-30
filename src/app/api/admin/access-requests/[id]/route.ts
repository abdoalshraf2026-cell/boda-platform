import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { notifyUsers } from "@/lib/notify";

/**
 * Decide one access request. "approve" is the only thing that ever opens a paid
 * course, and only an admin can call it.
 */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const body = await request.json();
    const action = String(body?.action ?? "");

    const accessRequest = await prisma.accessRequest.findUnique({
      where: { id },
      include: { course: { select: { id: true, slug: true, titleAr: true, titleEn: true } } },
    });
    if (!accessRequest) return badRequest("not_found");

    if (action === "approve") {
      await prisma.$transaction([
        prisma.accessRequest.update({
          where: { id },
          data: { status: "APPROVED", decidedAt: new Date(), decidedById: user.id },
        }),
        prisma.enrollment.upsert({
          where: {
            userId_courseId: { userId: accessRequest.userId, courseId: accessRequest.courseId },
          },
          create: {
            userId: accessRequest.userId,
            courseId: accessRequest.courseId,
            status: "ACTIVE",
            source: "PAID",
            grantedById: user.id,
          },
          update: { status: "ACTIVE", source: "PAID", grantedById: user.id },
        }),
      ]);

      await notifyUsers([
        {
          userId: accessRequest.userId,
          type: "ACCESS_APPROVED",
          titleAr: "الكورس اتفتح 🎉",
          titleEn: "Your course is open",
          bodyAr: `تم فتح «${accessRequest.course.titleAr}» لك. تقدر تبدأ دلوقتي.`,
          bodyEn: `"${accessRequest.course.titleEn}" is unlocked. You can start now.`,
          href: `/courses/${accessRequest.course.slug}`,
        },
      ]);

      return NextResponse.json({ ok: true, status: "APPROVED" });
    }

    if (action === "reject") {
      await prisma.accessRequest.update({
        where: { id },
        data: { status: "REJECTED", decidedAt: new Date(), decidedById: user.id },
      });
      await notifyUsers([
        {
          userId: accessRequest.userId,
          type: "ACCESS_REJECTED",
          titleAr: "طلب فتح الكورس محتاج مراجعة",
          titleEn: "Your course request needs a follow-up",
          bodyAr: "لسه محتاجين نتأكد من التحويل. كلمنا على تيليجرام ونخلصها.",
          bodyEn: "We still need to confirm the transfer. Message us on Telegram.",
          href: `/courses/${accessRequest.course.slug}/buy`,
        },
      ]);
      return NextResponse.json({ ok: true, status: "REJECTED" });
    }

    if (action === "reopen") {
      await prisma.accessRequest.update({
        where: { id },
        data: { status: "PENDING", decidedAt: null, decidedById: null },
      });
      return NextResponse.json({ ok: true, status: "PENDING" });
    }

    return badRequest("invalid_action");
  } catch (err) {
    return serverError(err);
  }
}
