import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { asBool, asInt, clampText } from "@/lib/utils";
import { isSupportedVideoUrl } from "@/lib/video";

/** Create a lesson inside a section. */
export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const sectionId = String(body.sectionId ?? "");
    const titleAr = clampText(body.titleAr, 200);
    const titleEn = clampText(body.titleEn, 200);
    if (!sectionId || (!titleAr && !titleEn)) return badRequest("missing_fields");

    const section = await prisma.courseSection.findUnique({
      where: { id: sectionId },
      select: { id: true, courseId: true },
    });
    if (!section) return badRequest("not_found");

    const last = await prisma.lesson.findFirst({
      where: { sectionId },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const lesson = await prisma.lesson.create({
      data: {
        courseId: section.courseId,
        sectionId,
        titleAr: titleAr || titleEn,
        titleEn: titleEn || titleAr,
        descriptionAr: clampText(body.descriptionAr, 5000) || null,
        descriptionEn: clampText(body.descriptionEn, 5000) || null,
        order: (last?.order ?? -1) + 1,
        isPublished: body.isPublished === undefined ? true : asBool(body.isPublished),
      },
    });

    return NextResponse.json({ ok: true, lesson });
  } catch (err) {
    return serverError(err);
  }
}

/** Reorder lessons inside a section. Body: { sectionId, ids: string[] } */
export async function PUT(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const sectionId = String(body.sectionId ?? "");
    const ids: string[] = Array.isArray(body.ids) ? body.ids.map(String) : [];
    if (!sectionId || !ids.length) return badRequest("missing_fields");

    const lessons = await prisma.lesson.findMany({ where: { sectionId }, select: { id: true } });
    const valid = new Set(lessons.map((lesson) => lesson.id));
    if (ids.length !== lessons.length || ids.some((id) => !valid.has(id))) {
      return badRequest("invalid_order");
    }

    await prisma.$transaction([
      ...ids.map((id, index) => prisma.lesson.update({ where: { id }, data: { order: -1000 - index } })),
      ...ids.map((id, index) => prisma.lesson.update({ where: { id }, data: { order: index } })),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}

/** Attach or replace a lesson video. Body: { lessonId, provider: 'LOCAL'|'LINK', storageKey?, url?, durationSeconds?, originalName?, sizeBytes?, mimeType? } */
export async function PATCH(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const lessonId = String(body.lessonId ?? "");
    if (!lessonId) return badRequest("missing_lesson");

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { video: true },
    });
    if (!lesson) return badRequest("not_found");

    const provider = body.provider === "LINK" ? "LINK" : "LOCAL";
    let data: {
      provider: string;
      storageKey: string | null;
      url: string | null;
      mimeType: string | null;
      sizeBytes: number | null;
      originalName: string | null;
      durationSeconds: number | null;
    };

    if (provider === "LINK") {
      const url = clampText(body.url, 1000);
      if (!isSupportedVideoUrl(url)) return badRequest("invalid_url");
      data = {
        provider: "LINK",
        storageKey: null,
        url,
        mimeType: null,
        sizeBytes: null,
        originalName: null,
        durationSeconds: Math.max(0, asInt(body.durationSeconds, 0)) || null,
      };
      if (lesson.video?.storageKey?.startsWith("media:")) {
        await prisma.media.deleteMany({ where: { id: lesson.video.storageKey.slice("media:".length) } }).catch(() => null);
      } else if (lesson.video?.storageKey) {
        const { storage } = await import("@/lib/storage");
        await storage.delete(lesson.video.storageKey).catch(() => null);
      }
    } else {
      const storageKey = clampText(body.storageKey, 300);
      if (!storageKey) return badRequest("missing_file");
      data = {
        provider: "LOCAL",
        storageKey,
        url: null,
        mimeType: clampText(body.mimeType, 120) || null,
        sizeBytes: Math.max(0, asInt(body.sizeBytes, 0)) || null,
        originalName: clampText(body.originalName, 240) || null,
        durationSeconds: Math.max(0, asInt(body.durationSeconds, 0)) || null,
      };
    }

    let video;
    if (lesson.video) {
      video = await prisma.video.update({ where: { id: lesson.video.id }, data });
    } else {
      video = await prisma.video.create({ data });
      await prisma.lesson.update({ where: { id: lessonId }, data: { videoId: video.id } });
    }

    if (data.durationSeconds) {
      await prisma.lesson.update({ where: { id: lessonId }, data: { durationSeconds: data.durationSeconds } });
    }

    return NextResponse.json({ ok: true, video });
  } catch (err) {
    return serverError(err);
  }
}
