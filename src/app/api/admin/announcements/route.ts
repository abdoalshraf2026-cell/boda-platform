import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, clampText } from "@/lib/utils";
import { notifyAllStudents } from "@/lib/notify";

export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    const body = await request.json();
    const titleAr = clampText(body.titleAr, 200);
    const titleEn = clampText(body.titleEn, 200);
    const bodyAr = clampText(body.bodyAr, 4000);
    const bodyEn = clampText(body.bodyEn, 4000);
    if (!titleAr && !titleEn) return badRequest("title_required");
    if (!bodyAr && !bodyEn) return badRequest("body_required");

    const isPublished = body.isPublished === undefined ? true : asBool(body.isPublished);
    const imageKey = clampText(body.imageKey ?? "", 300);
    const isPinned = body.isPinned === undefined ? false : asBool(body.isPinned);
    const rawPublishAt = typeof body.publishAt === "string" ? body.publishAt.trim() : "";
    const publishAt = rawPublishAt ? new Date(rawPublishAt) : new Date();
    if (Number.isNaN(publishAt.getTime())) return badRequest("bad_publish_at");
    const announcement = await prisma.announcement.create({
      data: {
        titleAr: titleAr || titleEn,
        titleEn: titleEn || titleAr,
        bodyAr: bodyAr || bodyEn,
        bodyEn: bodyEn || bodyAr,
        imageKey,
        isPinned,
        publishAt,
        isPublished,
      },
    });

    if (isPublished) {
      await notifyAllStudents({
        type: "ANNOUNCEMENT",
        titleAr: announcement.titleAr,
        titleEn: announcement.titleEn,
        bodyAr: announcement.bodyAr,
        bodyEn: announcement.bodyEn,
        href: "/announcements",
      });
    }

    return NextResponse.json({ ok: true, announcement });
  } catch (err) {
    return serverError(err);
  }
}
